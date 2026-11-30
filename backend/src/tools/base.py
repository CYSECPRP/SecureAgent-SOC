"""
Base Tool Framework & Security Interceptor.
Every tool execution in SecureAgent-SOC is intercepted to enforce:
1. SC2 OPA Tool Least Privilege (tool_access.rego)
2. SC2 OPA Taint-Gated Execution (taint_lineage.rego)
3. N3 Agent Watchdog Runtime Anomaly & Rate Limiting
4. Evidence Node creation with SHA-256 fingerprint
5. Forensic logging into N4 Signed Evidence Ledger
"""

import asyncio
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
import functools
import hashlib
import json
import logging
from typing import Any, Callable, Dict, List, Optional

from src.security_controls.opa_client import OPAClient, opa_client
from src.background_methods.n3_agent_watchdog import agent_watchdog
from src.background_methods.n4_evidence_ledger import evidence_ledger
from src.utils.timing import ExecutionTimer

logger = logging.getLogger("secureagent.tools.base")

_opa_client = opa_client


@dataclass
class EvidenceNode:
    """Factual evidence unit for the Evidence DAG and EGS verification."""
    id: str
    node_type: str  # IOC | ARTIFACT | TOPOLOGY | THREAT_INTEL | SIGNATURE
    title: str
    details: Dict[str, Any]
    evidence_hash: str
    source_ref: str
    taint_score: float = 0.0
    is_verified: bool = True
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    execution_ms: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class ToolResult:
    success: bool
    data: Dict[str, Any]
    error: Optional[str] = None
    evidence_node: Optional[EvidenceNode] = None
    execution_ms: float = 0.0
    stage_timings_ms: Dict[str, float] = field(default_factory=dict)


@dataclass
class ToolDefinition:
    name: str
    description: str
    parameters: Dict[str, Any]  # JSON schema format
    func: Callable

    def to_ollama_tool(self) -> Dict[str, Any]:
        """Convert to standard Ollama / OpenAI function calling schema."""
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters,
            },
        }


async def execute_secure_tool(
    agent_role: str,
    tool_name: str,
    tool_func: Callable,
    params: Dict[str, Any],
    taint_score: float = 0.0,
    incident_id: str = "INC-UNKNOWN",
) -> ToolResult:
    """
    Central security interceptor for all specialist tool calls:
    1. OPA Role Authorization Check
    2. OPA Taint Lineage Check
    3. N3 Agent Watchdog Rate & Burst Limit Check
    4. Execution & Timing
    5. Evidence Node Generation & Evidence Ledger commit
    """
    timer = ExecutionTimer(f"tool:{tool_name}")

    # 1. OPA Tool Access Check
    with timer.stage("opa_tool_access_ms"):
        is_authorized = await _opa_client.authorize_tool(agent_role=agent_role, tool_name=tool_name)
    if not is_authorized:
        err = f"OPA Authorization Denied: Agent role '{agent_role}' is not permitted to execute tool '{tool_name}'."
        logger.warning(err)
        rep = timer.stop()
        return ToolResult(success=False, data={}, error=err, execution_ms=rep["total_ms"], stage_timings_ms=rep["stages_ms"])

    # 2. OPA Taint Lineage Check
    with timer.stage("opa_taint_lineage_ms"):
        taint_allowed = await _opa_client.evaluate_taint_execution(
            tool_name=tool_name, taint_score=taint_score, human_approved=False
        )
    if not taint_allowed:
        err = f"OPA Taint Lineage Blocked: Tool '{tool_name}' barred for high taint ({taint_score:.2f} > 0.40) without analyst approval."
        logger.warning(err)
        rep = timer.stop()
        return ToolResult(success=False, data={}, error=err, execution_ms=rep["total_ms"], stage_timings_ms=rep["stages_ms"])

    # 3. N3 Agent Watchdog Pre-Execution Check
    with timer.stage("n3_watchdog_pre_ms"):
        watchdog_status = agent_watchdog.check_pre_execution(agent_id=agent_role, proposed_tool=tool_name, params=params)
    if not watchdog_status.is_safe:
        err = f"N3 Agent Watchdog Interception: Agent '{agent_role}' is FROZEN. Reason: {watchdog_status.violation_reason}"
        logger.error(err)
        rep = timer.stop()
        return ToolResult(success=False, data={}, error=err, execution_ms=rep["total_ms"], stage_timings_ms=rep["stages_ms"])

    # 4. Tool Execution
    try:
        with timer.stage("tool_exec_ms"):
            if asyncio.iscoroutinefunction(tool_func):
                data = await tool_func(**params)
            else:
                data = tool_func(**params)
    except Exception as e:
        logger.error(f"Tool execution failed for '{tool_name}': {e}")
        rep = timer.stop()
        return ToolResult(success=False, data={}, error=str(e), execution_ms=rep["total_ms"], stage_timings_ms=rep["stages_ms"])

    tool_exec_ms = timer.stages_ms.get("tool_exec_ms", 0.0)

    # 5. N3 Agent Watchdog Post-Execution Recording (real measured tool duration)
    with timer.stage("n3_watchdog_post_ms"):
        agent_watchdog.record_post_execution(
            agent_id=agent_role,
            tool_name=tool_name,
            token_count=150,
            duration_ms=tool_exec_ms,
            success=True,
        )

    # 6. Generate Cryptographic Evidence Node
    with timer.stage("evidence_hash_ms"):
        ev_json = json.dumps(data, sort_keys=True)
        ev_hash = hashlib.sha256(ev_json.encode("utf-8")).hexdigest()
        node_id = f"EV-{tool_name.upper()}-{ev_hash[:8]}"

    # 7. Commit to N4 Signed Evidence Ledger
    with timer.stage("n4_ledger_ms"):
        try:
            evidence_ledger.append_entry(
                incident_id=incident_id,
                agent_id=agent_role,
                action=f"EXECUTE_TOOL:{tool_name}",
                evidence_payload=data,
            )
        except Exception as e:
            logger.warning(f"Failed to record tool execution to N4 Ledger: {e}")

    rep = timer.stop()
    evidence = EvidenceNode(
        id=node_id,
        node_type="TOOL_RESULT",
        title=f"{tool_name} Output",
        details=data,
        evidence_hash=ev_hash,
        source_ref=f"{agent_role}:{tool_name}",
        taint_score=taint_score,
        is_verified=True,
        execution_ms=rep["total_ms"],
    )

    return ToolResult(
        success=True,
        data=data,
        evidence_node=evidence,
        execution_ms=rep["total_ms"],
        stage_timings_ms=rep["stages_ms"],
    )
