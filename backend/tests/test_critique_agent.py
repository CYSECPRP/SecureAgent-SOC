import pytest
from src.agents.critique_agent import verify_grounding_statically, critique_node
from src.agents.quality_checker import calculate_egs


def test_calculate_egs_formula():
    evidence_nodes = [
        {"id": "EV-1", "is_verified": True},
        {"id": "EV-2", "is_verified": True},
    ]

    # Perfect grounding: cites EV-1 and EV-2 (both verified) -> EGS = 1.0
    h1 = {"verdict": "MALICIOUS", "cited_evidence_ids": ["EV-1", "EV-2"]}
    assert calculate_egs(h1, evidence_nodes) == 1.0

    # Half grounded: cites EV-1 and non-existent EV-3 -> EGS = 0.5
    h2 = {"verdict": "MALICIOUS", "cited_evidence_ids": ["EV-1", "EV-3"]}
    assert calculate_egs(h2, evidence_nodes) == 0.5

    # Completely ungrounded: cites EV-4 only -> EGS = 0.0
    h3 = {"verdict": "MALICIOUS", "cited_evidence_ids": ["EV-4"]}
    assert calculate_egs(h3, evidence_nodes) == 0.0

    # Benign with no claims -> EGS = 1.0
    h4 = {"verdict": "BENIGN", "cited_evidence_ids": []}
    assert calculate_egs(h4, evidence_nodes) == 1.0


def test_verify_grounding_statically_catches_hallucinations():
    evidence_nodes = [
        {"id": "EV-AUTH", "details": {"is_valid": False, "reason": "DIRECT_DMZ_TO_DB_PROHIBITED"}},
    ]

    # 1. Hallucinated missing evidence
    h_missing = {
        "verdict": "MALICIOUS",
        "confidence": 0.90,
        "cited_evidence_ids": ["EV-NONEXISTENT"],
    }
    is_valid, objections = verify_grounding_statically(h_missing, evidence_nodes)
    assert is_valid is False
    assert any(o["code"] == "MISSING_EVIDENCE" for o in objections)

    # 2. Hallucinated lateral movement breach despite N1 rejection
    h_lateral = {
        "verdict": "MALICIOUS",
        "confidence": 0.90,
        "reasoning": "Adversary achieved successful lateral movement from DMZ into core DB.",
        "cited_evidence_ids": ["EV-AUTH"],
    }
    is_valid_lat, objections_lat = verify_grounding_statically(h_lateral, evidence_nodes)
    assert is_valid_lat is False
    assert any(o["code"] == "HALLUCINATED_ATTACK_PATH" for o in objections_lat)

    # 3. Unjustified Critical severity with low confidence
    h_severity = {
        "verdict": "MALICIOUS",
        "severity": "CRITICAL",
        "confidence": 0.65,
        "cited_evidence_ids": ["EV-AUTH"],
    }
    is_valid_sev, objections_sev = verify_grounding_statically(h_severity, evidence_nodes)
    assert is_valid_sev is False
    assert any(o["code"] == "UNJUSTIFIED_SEVERITY" for o in objections_sev)


@pytest.mark.asyncio
async def test_critique_node_round_escalation():
    # Test that ungrounded hypothesis on round 2 transitions to CONTESTED_ESCALATED
    state = {
        "incident_id": "INC-CRIT-TEST",
        "specialist_hypothesis": {
            "verdict": "MALICIOUS",
            "cited_evidence_ids": ["EV-FAKE"],
            "confidence": 0.90,
        },
        "evidence_nodes": [],
        "critique_rounds": 1,  # Round 1 already completed, this call will be round 2
        "critique_history": [],
    }

    res = await critique_node(state)
    assert res["critique_rounds"] == 2
    assert res["critique_decision"] == "CONTESTED_ESCALATED"
    assert len(res["critique_history"]) == 1
    assert "disagreement" in res["critique_history"][0]["summary"].lower()

