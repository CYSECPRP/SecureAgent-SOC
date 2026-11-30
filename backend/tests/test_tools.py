import pytest
from src.tools.phishing_tools import extract_email_artifacts, check_domain_reputation, whois_lookup
from src.tools.triage_tools import query_cmdb, check_firewall_rule, inspect_network_session
from src.tools.malware_tools import inspect_hash, check_virustotal, query_yara
from src.tools.intel_tools import query_feodo_c2, query_mitre_attack, correlate_campaign
from src.tools.base import execute_secure_tool, EvidenceNode


def test_phishing_tools():
    payload = {
        "email_text": "URGENT: Please verify your account at https://secure-paypal-login.xyz/update",
        "headers": {"from": "support@secure-paypal-login.xyz", "spf": "fail", "dkim": "none"},
    }
    artifacts = extract_email_artifacts(payload)
    assert artifacts["is_authentication_failed"] is True
    assert len(artifacts["urls_found"]) == 1
    assert "urgent" in artifacts["urgent_triggers"]

    rep = check_domain_reputation("https://secure-paypal-login.xyz/update")
    assert rep["has_suspicious_tld"] is True
    assert "paypal" in rep["spoofed_brands"]
    assert rep["verdict"] == "SUSPICIOUS"

    who = whois_lookup("secure-paypal-login.xyz")
    assert who["is_newly_registered"] is True


def test_triage_tools():
    # CMDB query
    cmdb_data = query_cmdb("10.0.1.10")
    assert cmdb_data["found"] is True
    assert cmdb_data["hostname"] == "web-prod-01"
    assert cmdb_data["criticality"] == 0.6

    # N1 Path check - valid
    fw_valid = check_firewall_rule("10.0.2.102", "10.0.4.50", protocol="SSH", port=22)
    assert fw_valid["is_valid"] is True
    assert fw_valid["status"] == "VERIFIED"

    # N1 Path check - impossible DMZ to DB
    fw_invalid = check_firewall_rule("10.0.1.10", "10.0.3.50")
    assert fw_invalid["is_valid"] is False
    assert fw_invalid["violation_code"] == "DIRECT_DMZ_TO_DB_PROHIBITED"


def test_malware_tools():
    # Mimikatz known hash
    mimikatz_hash = "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6"
    res = inspect_hash(mimikatz_hash)
    assert res["found"] is True
    assert res["classification"] == "MALICIOUS"
    assert "Mimikatz" in res["malware_family"]

    vt = check_virustotal(mimikatz_hash)
    assert vt["positives"] >= 50

    yara = query_yara(mimikatz_hash)
    assert yara["is_detected"] is True


def test_intel_tools():
    # MITRE ATT&CK
    t1566 = query_mitre_attack("T1566")
    assert t1566["technique_id"] == "T1566"
    assert t1566["name"] == "Phishing"

    # Feodo C2 lookup
    c2 = query_feodo_c2("198.51.100.5")
    assert c2["found"] is True
    assert c2["c2_status"] == "ONLINE_ACTIVE_C2"

    # Campaign correlation
    camp = correlate_campaign("mimikatz")
    assert "FIN7" in camp["associated_threat_actor"]


@pytest.mark.asyncio
async def test_execute_secure_tool_interception():
    # Authorized tool execution with OPA & Watchdog
    res = await execute_secure_tool(
        agent_role="phishing_agent",
        tool_name="whois_lookup",
        tool_func=whois_lookup,
        params={"domain": "example.com"},
        taint_score=0.10,
        incident_id="INC-TOOL-TEST",
    )
    assert res.success is True
    assert res.evidence_node is not None
    assert res.evidence_node.id.startswith("EV-WHOIS_LOOKUP-")
    assert res.evidence_node.evidence_hash is not None

    # Unauthorized tool execution (OPA least privilege block)
    res_unauth = await execute_secure_tool(
        agent_role="phishing_agent",
        tool_name="query_cmdb",  # phishing_agent is NOT permitted to query_cmdb
        tool_func=query_cmdb,
        params={"ip_or_host": "10.0.1.10"},
        taint_score=0.10,
    )
    assert res_unauth.success is False
    assert "OPA Authorization Denied" in res_unauth.error

