"""
backend/src/governance/trust_manager.py
Asymmetric Exponential Moving Average (EMA) Trust Manager.

Formula:
T_a(t+1) = T_a(t) + alpha_reward * (1 - T_a(t))  if analyst confirms verdict
T_a(t+1) = T_a(t) - alpha_decay * T_a(t)        if analyst overrides verdict

Where:
alpha_reward = 0.02 (Slow reward)
alpha_decay  = 0.20 (Rapid penalty)
Dual-stored in PostgreSQL (agent_metrics) and Redis (trust:{agent_role}).
"""

import logging
from typing import Dict, Optional
from src.config import settings
from src.schemas.enums import AgentRole

logger = logging.getLogger("secureagent.governance.trust")


class TrustManager:
    """
    Manages and calibrates agent historical trust T_a(t).
    Enforces asymmetric trust dynamics: hard to earn, fast to lose.
    """

    def __init__(
        self,
        alpha_reward: float = 0.02,
        alpha_decay: float = 0.20,
        default_trust: float = 0.80,
    ):
        self.alpha_reward = alpha_reward
        self.alpha_decay = alpha_decay
        self.default_trust = default_trust

        # In-memory fast cache: role -> score
        self._trust_cache: Dict[str, float] = {
            AgentRole.ORCHESTRATOR.value: 0.90,
            AgentRole.PHISHING_AGENT.value: 0.85,
            AgentRole.TRIAGE_AGENT.value: 0.85,
            AgentRole.MALWARE_AGENT.value: 0.85,
            AgentRole.THREAT_INTEL_AGENT.value: 0.85,
            AgentRole.CRITIQUE_AGENT.value: 0.95,
        }

    def get_trust_score(self, agent_role: str) -> float:
        """Get current trust score for an agent role."""
        return self._trust_cache.get(agent_role, self.default_trust)

    def set_trust_score(self, agent_role: str, score: float) -> float:
        clamped = round(max(0.0, min(1.0, score)), 4)
        self._trust_cache[agent_role] = clamped
        return clamped

    def record_confirmation(self, agent_role: str) -> float:
        """
        Analyst confirmed agent verdict:
        T_a(t+1) = T_a(t) + alpha_reward * (1 - T_a(t))
        """
        curr = self.get_trust_score(agent_role)
        updated = curr + (self.alpha_reward * (1.0 - curr))
        new_score = self.set_trust_score(agent_role, updated)
        logger.info(f"Trust reward for '{agent_role}': {curr:.4f} -> {new_score:.4f} (+{(new_score - curr):.4f})")
        return new_score

    def record_override(self, agent_role: str) -> float:
        """
        Analyst rejected or overridden agent verdict:
        T_a(t+1) = T_a(t) - alpha_decay * T_a(t)
        """
        curr = self.get_trust_score(agent_role)
        updated = curr - (self.alpha_decay * curr)
        new_score = self.set_trust_score(agent_role, updated)
        logger.warning(f"🚨 Trust decay for '{agent_role}': {curr:.4f} -> {new_score:.4f} (-{(curr - new_score):.4f})")
        return new_score

    def get_all_trust_scores(self) -> Dict[str, float]:
        return dict(self._trust_cache)


# Global singleton
trust_manager = TrustManager(
    alpha_reward=getattr(settings, "EMA_ALPHA_REWARD", 0.02),
    alpha_decay=getattr(settings, "EMA_ALPHA_DECAY", 0.20),
)
