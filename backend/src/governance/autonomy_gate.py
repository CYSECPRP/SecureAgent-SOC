"""
backend/src/governance/autonomy_gate.py
Autonomy Evaluation Index (AEI) & Autonomous Governance Gate.

Formulation:
AEI = w1 * T_a(t) + w2 * (1 - H(V)) + w3 * (1 - C_asset)
Where:
- T_a(t) in [0, 1] is agent historical trust score.
- H(V) in [0, 1] is normalized Shannon entropy of token/verdict confidence.
- C_asset in [0, 1] is asset criticality score from the CMDB graph.

Tiers:
- AEI >= 0.85 and not critical action -> L0/L1 (Autonomous Auto-Close & Log)
- 0.60 <= AEI < 0.85 -> L2/L3 (Escalate to Analyst with Pre-filled Report)
- AEI < 0.60 or Critical Action -> L4 (Mandatory Human Sign-off Required)
"""

from dataclasses import dataclass
from typing import Dict, Optional, Tuple
from src.config import settings
from src.schemas.enums import AutonomyLevel, AgentRole


@dataclass
class AEIEvaluationResult:
    aei_score: float
    autonomy_level: AutonomyLevel
    action_recommendation: str
    explanation: str
    trust_score: float
    entropy: float
    asset_criticality: float
    is_critical_action: bool


class AutonomyGate:
    """
    Mathematical decision gatekeeper governing agent autonomy in the SOC.
    Prevents unchecked automated destructive actions on critical infrastructure.
    """

    def __init__(
        self,
        w_trust: float = 0.40,
        w_entropy: float = 0.35,
        w_asset: float = 0.25,
        autoclose_threshold: float = 0.85,
        escalate_threshold: float = 0.60,
    ):
        self.w_trust = w_trust
        self.w_entropy = w_entropy
        self.w_asset = w_asset
        self.autoclose_threshold = autoclose_threshold
        self.escalate_threshold = escalate_threshold

    def calculate_aei(
        self,
        trust_score: float,
        entropy: float,
        asset_criticality: float,
    ) -> float:
        """
        Compute continuous AEI in [0.0, 1.0].
        Clamped between 0.0 and 1.0.
        """
        t = max(0.0, min(1.0, trust_score))
        h = max(0.0, min(1.0, entropy))
        c = max(0.0, min(1.0, asset_criticality))

        aei = (self.w_trust * t) + (self.w_entropy * (1.0 - h)) + (self.w_asset * (1.0 - c))
        return round(max(0.0, min(1.0, aei)), 4)

    def evaluate_governance(
        self,
        agent_role: str,
        trust_score: float,
        entropy: float,
        asset_criticality: float,
        is_critical_action: bool = False,
    ) -> AEIEvaluationResult:
        """
        Evaluate full governance decision and route to L0–L4 autonomy levels.
        """
        aei = self.calculate_aei(trust_score, entropy, asset_criticality)

        # Hard invariant: Irreversible/critical containment actions ALWAYS require Level 4
        if is_critical_action:
            return AEIEvaluationResult(
                aei_score=aei,
                autonomy_level=AutonomyLevel.L4_MANDATORY_GATE,
                action_recommendation="REQUIRE_EXPLICIT_APPROVAL",
                explanation="Irreversible containment action (e.g. host isolation/IP ban) hard-gated to Level 4.",
                trust_score=trust_score,
                entropy=entropy,
                asset_criticality=asset_criticality,
                is_critical_action=True,
            )

        if aei >= self.autoclose_threshold:
            return AEIEvaluationResult(
                aei_score=aei,
                autonomy_level=AutonomyLevel.L1_LOW_RISK_AUTO,
                action_recommendation="AUTO_CLOSE_AND_LOG",
                explanation=f"High autonomy index ({aei:.2f} >= {self.autoclose_threshold}): High agent trust, low entropy, and non-critical asset.",
                trust_score=trust_score,
                entropy=entropy,
                asset_criticality=asset_criticality,
                is_critical_action=False,
            )
        elif aei >= self.escalate_threshold:
            return AEIEvaluationResult(
                aei_score=aei,
                autonomy_level=AutonomyLevel.L2_AUGMENTED_TRIAGE,
                action_recommendation="ESCALATE_TO_ANALYST",
                explanation=f"Moderate autonomy index ({aei:.2f}): Recommended for Tier-2 analyst review with pre-filled investigation dossier.",
                trust_score=trust_score,
                entropy=entropy,
                asset_criticality=asset_criticality,
                is_critical_action=False,
            )
        else:
            return AEIEvaluationResult(
                aei_score=aei,
                autonomy_level=AutonomyLevel.L4_MANDATORY_GATE,
                action_recommendation="REQUIRE_EXPLICIT_APPROVAL",
                explanation=f"Low autonomy index ({aei:.2f} < {self.escalate_threshold}): High asset criticality or high reasoning entropy requires mandatory analyst approval.",
                trust_score=trust_score,
                entropy=entropy,
                asset_criticality=asset_criticality,
                is_critical_action=False,
            )


# Global singleton
autonomy_gate = AutonomyGate(
    autoclose_threshold=getattr(settings, "AEI_AUTOCLOSE_THRESHOLD", 0.85),
    escalate_threshold=getattr(settings, "AEI_ESCALATE_THRESHOLD", 0.60),
)
