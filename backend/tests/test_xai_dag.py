import pytest
from src.governance.xai_dag import XAIEvidenceDAG


def test_xai_dag_grounded_execution():
    engine = XAIEvidenceDAG()

    alert = {"source": "wazuh", "severity": "high", "taint_score": 0.20}
    evidence = [
        {"id": "ev-1", "title": "Failed SSH attempts > 50", "is_verified": True},
        {"id": "ev-2", "title": "Source IP in EmergingThreats C2 list", "is_verified": True},
    ]
    claims = [
        {
            "id": "claim-1",
            "agent_role": "triage_agent",
            "hypothesis": "External brute-force attack originating from malicious C2",
            "cited_evidence": ["ev-1", "ev-2"],
        }
    ]
    critique = [{"round": 1, "status": "APPROVED", "objections": []}]
    verdict = {"decision": "MALICIOUS", "confidence": 0.95}

    graph = engine.build_graph(
        incident_id="INC-DAG-01",
        alert_payload=alert,
        evidence_nodes=evidence,
        specialist_claims=claims,
        critique_history=critique,
        final_verdict=verdict,
    )

    assert graph.egs_score == 1.0
    assert graph.is_grounded is True
    assert len(graph.ungrounded_claims) == 0

    # React-Flow schema assertions
    assert len(graph.nodes) >= 5  # Alert + 2 Evidence + 1 Claim + 1 Critique + 1 Verdict
    assert len(graph.edges) >= 4

    for node in graph.nodes:
        assert "id" in node
        assert "position" in node
        assert "x" in node["position"]
        assert "y" in node["position"]
        assert "data" in node
        assert "label" in node["data"]


def test_xai_dag_detects_hallucinated_claim():
    engine = XAIEvidenceDAG()

    alert = {"source": "suricata", "severity": "medium"}
    evidence = [
        {"id": "ev-1", "title": "Port sweep detected", "is_verified": True},
    ]
    # Agent hallucinated that hash was found in Feodo, citing nonexistent evidence "ev-phantom"
    claims = [
        {
            "id": "claim-hallucinated",
            "agent_role": "malware_agent",
            "hypothesis": "Malware hash matched known Ransomware family",
            "cited_evidence": ["ev-1", "ev-phantom"],
        }
    ]
    verdict = {"decision": "MALICIOUS", "confidence": 0.90}

    graph = engine.build_graph(
        incident_id="INC-DAG-02",
        alert_payload=alert,
        evidence_nodes=evidence,
        specialist_claims=claims,
        critique_history=[],
        final_verdict=verdict,
    )

    # 1 of 2 cited evidence items verified -> EGS = 0.50
    assert graph.egs_score == 0.50
    assert graph.is_grounded is False
    assert "claim-hallucinated" in graph.ungrounded_claims

