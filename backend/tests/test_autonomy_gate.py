import tempfile
import pytest
from src.governance.autonomy_gate import AutonomyGate
from src.governance.trust_manager import TrustManager
from src.governance.lora_collector import LoRACollector
from src.schemas.enums import AutonomyLevel, AgentRole


def test_aei_calculation_formula():
    gate = AutonomyGate(w_trust=0.40, w_entropy=0.35, w_asset=0.25)

    # 1. High Trust (0.9), Low Entropy (0.1), Non-critical Asset (0.2)
    # AEI = 0.40*0.9 + 0.35*(1-0.1) + 0.25*(1-0.2) = 0.36 + 0.315 + 0.20 = 0.875
    aei_high = gate.calculate_aei(trust_score=0.90, entropy=0.10, asset_criticality=0.20)
    assert aei_high == 0.875

    # 2. Low Trust (0.4), High Entropy (0.8), Critical Asset (0.9)
    # AEI = 0.40*0.4 + 0.35*0.2 + 0.25*0.1 = 0.16 + 0.07 + 0.025 = 0.255
    aei_low = gate.calculate_aei(trust_score=0.40, entropy=0.80, asset_criticality=0.90)
    assert aei_low == 0.255


def test_autonomy_gate_routing_tiers():
    gate = AutonomyGate(autoclose_threshold=0.85, escalate_threshold=0.60)

    # L0/L1 Auto-Close
    res_l0 = gate.evaluate_governance(
        agent_role="triage_agent",
        trust_score=0.90,
        entropy=0.10,
        asset_criticality=0.10,
        is_critical_action=False,
    )
    assert res_l0.autonomy_level == AutonomyLevel.L1_LOW_RISK_AUTO
    assert res_l0.action_recommendation == "AUTO_CLOSE_AND_LOG"

    # L2 Escalate
    res_l2 = gate.evaluate_governance(
        agent_role="triage_agent",
        trust_score=0.70,
        entropy=0.30,
        asset_criticality=0.50,
        is_critical_action=False,
    )
    assert res_l2.autonomy_level == AutonomyLevel.L2_AUGMENTED_TRIAGE
    assert res_l2.action_recommendation == "ESCALATE_TO_ANALYST"

    # L4 Low Score
    res_l4 = gate.evaluate_governance(
        agent_role="triage_agent",
        trust_score=0.50,
        entropy=0.70,
        asset_criticality=0.80,
        is_critical_action=False,
    )
    assert res_l4.autonomy_level == AutonomyLevel.L4_MANDATORY_GATE
    assert res_l4.action_recommendation == "REQUIRE_EXPLICIT_APPROVAL"

    # Hard Invariant: Critical Action ALWAYS routes to L4 regardless of high AEI
    res_crit = gate.evaluate_governance(
        agent_role="triage_agent",
        trust_score=0.99,
        entropy=0.01,
        asset_criticality=0.10,
        is_critical_action=True,
    )
    assert res_crit.autonomy_level == AutonomyLevel.L4_MANDATORY_GATE
    assert res_crit.is_critical_action is True


def test_asymmetric_ema_trust_dynamics():
    tm = TrustManager(alpha_reward=0.02, alpha_decay=0.20, default_trust=0.80)
    role = "malware_agent"
    tm.set_trust_score(role, 0.80)

    # 1. Confirmation: Slow gain (+0.02 * (1 - 0.80) = +0.0040)
    new_t1 = tm.record_confirmation(role)
    assert round(new_t1, 4) == 0.8040

    # 2. Override: Rapid decay (-0.20 * 0.8040 = -0.1608)
    new_t2 = tm.record_override(role)
    assert round(new_t2, 4) == round(0.8040 - (0.20 * 0.8040), 4)
    assert new_t2 < 0.65  # Significant drop in a single step!


def test_lora_collector_exports():
    with tempfile.TemporaryDirectory() as tmpdir:
        out_file = f"{tmpdir}/test_lora.jsonl"
        collector = LoRACollector(output_path=out_file)

        assert collector.get_feedback_count() == 0

        collector.record_feedback(
            incident_id="INC-LORA-01",
            agent_role="phishing_agent",
            raw_alert_input={"subject": "Account Verification Urgent"},
            agent_hypothesis="Benign account update notice",
            analyst_verdict="MALICIOUS_SPEARPHISHING",
            analyst_notes="DKIM failure and credential harvest URL identified",
            is_override=True,
        )

        assert collector.get_feedback_count() == 1
        recent = collector.get_recent_feedback(limit=5)
        assert len(recent) == 1
        rec = recent[0]
        assert rec["is_override"] is True
        assert "instruction" in rec
        assert "chosen_output" in rec
        assert "rejected_output" in rec
        assert "MALICIOUS_SPEARPHISHING" in rec["chosen_output"]
