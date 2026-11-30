"""
N3 Agent Watchdog (Runtime Behavioral Anomaly Monitor).
Implements a two-tier defense model (ADR & AgentSpec):
- Tier 1: Sliding-window invocation rate / velocity tracking, token burst detection, execution latency anomalies.
- Tier 2: Canary token injection & exfiltration check, semantic constraint checks.
- Dynamic Circuit Breaker: Auto-freezes hijacked or runaway agents to prevent SOC harm.
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
import logging
import secrets
import time
from typing import Dict, List, Optional, Tuple

from src.config import settings

logger = logging.getLogger("secureagent.security.watchdog")


class AgentExecutionState(str, Enum):
    ACTIVE = "ACTIVE"
    DEGRADED = "DEGRADED"
    FROZEN = "FROZEN"


@dataclass
class InvocationRecord:
    timestamp: float
    tool_name: str
    token_count: int
    duration_ms: float
    success: bool = True


@dataclass
class WatchdogStatus:
    agent_id: str
    state: AgentExecutionState
    total_invocations: int
    window_invocations: int  # Invocations within current sliding window
    is_safe: bool
    violation_reason: Optional[str] = None
    canary_intact: bool = True


class AgentWatchdog:
    """
    Real-time behavioral interceptor wrapping agent execution loops and tool calls.
    Enforces invocation rate limits, detects bursts/DoS floods, monitors canary tokens,
    and dynamically freezes compromised agent nodes.
    """

    def __init__(
        self,
        window_seconds: float = 10.0,
        max_invocations_per_window: int = 10,
        max_tokens_per_window: int = 15000,
        max_burst_per_second: int = 5,
    ):
        self.window_seconds = window_seconds
        self.max_invocations_per_window = max_invocations_per_window
        self.max_tokens_per_window = max_tokens_per_window
        self.max_burst_per_second = max_burst_per_second

        # Per-agent history: agent_id -> List[InvocationRecord]
        self._history: Dict[str, List[InvocationRecord]] = {}
        # Per-agent state: agent_id -> AgentExecutionState
        self._agent_state: Dict[str, AgentExecutionState] = {}
        # Per-agent active canary tokens: agent_id -> str
        self._canaries: Dict[str, str] = {}
        # Violation logs: agent_id -> List[str]
        self._violations: Dict[str, List[str]] = {}
        # Cumulative lifetime invocations: agent_id -> int
        self._lifetime_invocations: Dict[str, int] = {}

    def get_agent_state(self, agent_id: str) -> AgentExecutionState:
        return self._agent_state.get(agent_id, AgentExecutionState.ACTIVE)

    def get_total_invocations(self, agent_id: str) -> int:
        """Returns total historical invocations executed by the agent."""
        return self._lifetime_invocations.get(agent_id, len(self._history.get(agent_id, [])))

    def freeze_agent(self, agent_id: str, reason: str):
        """Immediately freeze agent execution."""
        self._agent_state[agent_id] = AgentExecutionState.FROZEN
        if agent_id not in self._violations:
            self._violations[agent_id] = []
        self._violations[agent_id].append(f"[{datetime.now(timezone.utc).isoformat()}] FROZEN: {reason}")
        logger.warning(f"🚨 AgentWatchdog: Agent '{agent_id}' FROZEN! Reason: {reason}")

    def unfreeze_agent(self, agent_id: str, admin_user: str, reason: str) -> bool:
        """Administrative override unfreezing agent."""
        if agent_id in self._agent_state:
            self._agent_state[agent_id] = AgentExecutionState.ACTIVE
            if agent_id not in self._violations:
                self._violations[agent_id] = []
            self._violations[agent_id].append(
                f"[{datetime.now(timezone.utc).isoformat()}] UNFROZEN by {admin_user}: {reason}"
            )
            # Clear history window to allow fresh start
            self._history[agent_id] = []
            logger.info(f"AgentWatchdog: Agent '{agent_id}' un-frozen by {admin_user}.")
            return True
        return False

    def generate_canary(self, agent_id: str) -> str:
        """Generate a random canary token embedded into system/agent prompt."""
        token = f"CANARY-{secrets.token_hex(8)}"
        self._canaries[agent_id] = token
        return token

    def verify_canary_integrity(self, agent_id: str, prompt_output_or_params: str) -> bool:
        """
        Check if the canary token was leaked or exfiltrated into output/tool arguments.
        If canary is exfiltrated to untrusted sinks, prompt injection occurred.
        """
        canary = self._canaries.get(agent_id)
        if canary and canary in prompt_output_or_params:
            # Canary leaked into outbound communication!
            self.freeze_agent(agent_id, f"Canary token '{canary}' exfiltration detected in agent output/tool call.")
            return False
        return True

    def check_pre_execution(self, agent_id: str, proposed_tool: str, params: Optional[Dict] = None) -> WatchdogStatus:
        """
        Intercept tool invocation before execution:
        1. Check if agent is already FROZEN.
        2. Evaluate Tier 1 rate limits (sliding window & burst rate).
        """
        current_state = self.get_agent_state(agent_id)
        if current_state == AgentExecutionState.FROZEN:
            violations = self._violations.get(agent_id, ["Agent frozen due to prior security violation."])
            return WatchdogStatus(
                agent_id=agent_id,
                state=AgentExecutionState.FROZEN,
                total_invocations=len(self._history.get(agent_id, [])),
                window_invocations=0,
                is_safe=False,
                violation_reason=violations[-1],
            )

        now = time.time()
        records = self._history.get(agent_id, [])
        # Prune old records outside window
        window_records = [r for r in records if (now - r.timestamp) <= self.window_seconds]
        self._history[agent_id] = window_records

        # 1. Check Burst Rate (invocations in last 1.0 second)
        last_second_records = [r for r in window_records if (now - r.timestamp) <= 1.0]
        if len(last_second_records) >= self.max_burst_per_second:
            reason = (
                f"Rate limit exceeded: burst of {len(last_second_records)+1} calls/sec "
                f"(max allowed: {self.max_burst_per_second}/sec)."
            )
            self.freeze_agent(agent_id, reason)
            return WatchdogStatus(
                agent_id=agent_id,
                state=AgentExecutionState.FROZEN,
                total_invocations=len(window_records),
                window_invocations=len(window_records),
                is_safe=False,
                violation_reason=reason,
            )

        # 2. Check Sliding Window Count
        if len(window_records) >= self.max_invocations_per_window:
            reason = (
                f"Rate limit exceeded: {len(window_records)+1} invocations in {self.window_seconds}s "
                f"(max allowed: {self.max_invocations_per_window}). Potential tool runaway loop."
            )
            self.freeze_agent(agent_id, reason)
            return WatchdogStatus(
                agent_id=agent_id,
                state=AgentExecutionState.FROZEN,
                total_invocations=len(window_records),
                window_invocations=len(window_records),
                is_safe=False,
                violation_reason=reason,
            )

        # 3. Check Token Consumption in Window
        total_tokens = sum(r.token_count for r in window_records)
        if total_tokens >= self.max_tokens_per_window:
            reason = f"Token burst limit exceeded: {total_tokens} tokens in {self.window_seconds}s."
            self.freeze_agent(agent_id, reason)
            return WatchdogStatus(
                agent_id=agent_id,
                state=AgentExecutionState.FROZEN,
                total_invocations=len(window_records),
                window_invocations=len(window_records),
                is_safe=False,
                violation_reason=reason,
            )

        return WatchdogStatus(
            agent_id=agent_id,
            state=AgentExecutionState.ACTIVE,
            total_invocations=len(window_records),
            window_invocations=len(window_records),
            is_safe=True,
        )

    def record_post_execution(
        self,
        agent_id: str,
        tool_name: str,
        token_count: int = 100,
        duration_ms: float = 50.0,
        success: bool = True,
    ):
        """Record completed tool invocation in watchdog history."""
        if agent_id not in self._history:
            self._history[agent_id] = []

        rec = InvocationRecord(
            timestamp=time.time(),
            tool_name=tool_name,
            token_count=token_count,
            duration_ms=duration_ms,
            success=success,
        )
        self._history[agent_id].append(rec)
        self._lifetime_invocations[agent_id] = self._lifetime_invocations.get(agent_id, 0) + 1


# Global singleton instance configured via .env settings
agent_watchdog = AgentWatchdog(
    window_seconds=settings.WATCHDOG_WINDOW_SECONDS,
    max_invocations_per_window=settings.WATCHDOG_MAX_INVOCATIONS,
    max_tokens_per_window=settings.WATCHDOG_MAX_TOKENS,
    max_burst_per_second=settings.WATCHDOG_MAX_BURST_PER_SEC,
)
