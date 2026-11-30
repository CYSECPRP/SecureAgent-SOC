import pytest
from src.agents.graph import soc_swarm_app


@pytest.mark.asyncio
async def test_phishing_swarm_flow():
    initial_state = {
        "incident_id": "INC-TEST-PHISH-01",
        "alert_id": "ALT-001",
        "source": "email",
        "raw_payload": {
            "email_text": "Urgent update required: please verify password at https://bank-secure-auth.xyz/login",
            "headers": {"from": "attacker@bank-secure-auth.xyz", "spf": "fail", "dkim": "none"},
        },
        "taint_score": 0.85,
        "assigned_specialist": "",
        "extracted_iocs": {"urls": ["https://bank-secure-auth.xyz/login"]},
        "evidence_nodes": [],
        "specialist_hypothesis": None,
        "critique_history": [],
        "critique_rounds": 0,
        "critique_decision": "PENDING",
        "evidence_grounding_score": 0.0,
        "final_verdict": None,
        "confidence": 0.0,
        "entropy_score": 0.0,
        "autonomy_level": 0,
        "is_grounded": False,
        "requires_human_approval": False,
    }

    final_state = await soc_swarm_app.ainvoke(initial_state)

    assert final_state["assigned_specialist"] == "phishing_agent"
    assert len(final_state["evidence_nodes"]) >= 2
    assert final_state["evidence_grounding_score"] == 1.0
    assert final_state["is_grounded"] is True
    assert final_state["final_verdict"] in ["MALICIOUS", "SUSPICIOUS"]
    assert final_state["requires_human_approval"] is True  # High taint (0.85 > 0.40) requires human approval!


@pytest.mark.asyncio
async def test_triage_swarm_impossible_hop_flow():
    initial_state = {
        "incident_id": "INC-TEST-HOP-02",
        "alert_id": "ALT-002",
        "source": "lanl",
        "raw_payload": {
            "src_comp": "10.0.1.10",  # DMZ
            "dst_comp": "10.0.3.50",  # DB
            "auth_type": "Kerberos",
            "is_redteam": True,
        },
        "taint_score": 0.20,
        "assigned_specialist": "",
        "extracted_iocs": {},
        "evidence_nodes": [],
        "specialist_hypothesis": None,
        "critique_history": [],
        "critique_rounds": 0,
        "critique_decision": "PENDING",
        "evidence_grounding_score": 0.0,
        "final_verdict": None,
        "confidence": 0.0,
        "entropy_score": 0.0,
        "autonomy_level": 0,
        "is_grounded": False,
        "requires_human_approval": False,
    }

    final_state = await soc_swarm_app.ainvoke(initial_state)

    assert final_state["assigned_specialist"] == "triage_agent"
    assert len(final_state["evidence_nodes"]) >= 2
    # Verify N1 Graph Check recorded evidence of path rejection
    path_nodes = [e for e in final_state["evidence_nodes"] if "CHECK_FIREWALL_RULE" in e["id"]]
    assert len(path_nodes) >= 1
    assert path_nodes[0]["details"]["is_valid"] is False
    assert final_state["evidence_grounding_score"] == 1.0


@pytest.mark.asyncio
async def test_malware_swarm_flow():
    initial_state = {
        "incident_id": "INC-TEST-MALW-03",
        "alert_id": "ALT-003",
        "source": "wazuh",
        "raw_payload": {
            "sha256": "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6",  # Mimikatz
            "process_name": "mimikatz.exe",
        },
        "taint_score": 0.10,
        "assigned_specialist": "",
        "extracted_iocs": {},
        "evidence_nodes": [],
        "specialist_hypothesis": None,
        "critique_history": [],
        "critique_rounds": 0,
        "critique_decision": "PENDING",
        "evidence_grounding_score": 0.0,
        "final_verdict": None,
        "confidence": 0.0,
        "entropy_score": 0.0,
        "autonomy_level": 0,
        "is_grounded": False,
        "requires_human_approval": False,
    }

    final_state = await soc_swarm_app.ainvoke(initial_state)

    assert final_state["assigned_specialist"] == "malware_agent"
    assert final_state["final_verdict"] == "MALICIOUS"
    assert final_state["evidence_grounding_score"] == 1.0
    assert final_state["is_grounded"] is True

