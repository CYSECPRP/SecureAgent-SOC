import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_endpoint(client: AsyncClient):
    response = await client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["project"] == "SecureAgent-SOC"
    assert data["status"] == "online"
    assert "N1_Graph_Check" in data["background_methods"]
    assert "N2_Critique_Agent" in data["background_methods"]
    assert "N3_Agent_Watchdog" in data["background_methods"]
    assert "N4_Signed_Evidence_Ledger" in data["background_methods"]
    assert "N5_Auto_Rule_Generator" in data["background_methods"]
    assert "SC1_Input_Sanitizer" in data["security_controls"]
    assert "SC2_OPA_Tool_Authorizer" in data["security_controls"]
    assert "SC3_Memory_Poisoning_Guard" in data["security_controls"]


@pytest.mark.asyncio
async def test_health_check_endpoint(client: AsyncClient):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "services" in data
    assert "version" in data
    assert "environment" in data


@pytest.mark.asyncio
async def test_sse_api_endpoints(client: AsyncClient):
    # 1. Topology summary
    resp_top = await client.get("/api/v1/sse/topology")
    assert resp_top.status_code == 200
    top_data = resp_top.json()
    assert top_data["total_hosts"] >= 9
    assert top_data["total_edges"] >= 10

    # 2. Valid path
    resp_valid = await client.post(
        "/api/v1/sse/validate-path",
        json={"source": "10.0.2.102", "destination": "10.0.4.50", "protocol": "SSH", "port": 22},
    )
    assert resp_valid.status_code == 200
    assert resp_valid.json()["is_valid"] is True
    assert resp_valid.json()["status"] == "VERIFIED"

    # 3. Impossible DMZ -> DB hop
    resp_invalid = await client.post(
        "/api/v1/sse/validate-path",
        json={"source": "10.0.1.10", "destination": "10.0.3.50"},
    )
    assert resp_invalid.status_code == 200
    assert resp_invalid.json()["is_valid"] is False
    assert resp_invalid.json()["status"] == "REJECTED_UNREACHABLE"
    assert resp_invalid.json()["violation_code"] == "DIRECT_DMZ_TO_DB_PROHIBITED"


@pytest.mark.asyncio
async def test_watchdog_api_endpoints(client: AsyncClient):
    agent_id = "api_test_agent"
    # Status check
    resp_status = await client.get(f"/api/v1/watchdog/status?agent_id={agent_id}")
    assert resp_status.status_code == 200
    assert resp_status.json()["is_safe"] is True

    # Record tool invocation
    resp_rec = await client.post(
        f"/api/v1/watchdog/record?agent_id={agent_id}&tool_name=check_virustotal&token_count=120"
    )
    assert resp_rec.status_code == 200
    assert resp_rec.json()["is_safe"] is True
    assert resp_rec.json()["status"] == "RECORDED"


@pytest.mark.asyncio
async def test_ledger_api_endpoints(client: AsyncClient):
    # 1. Append record
    payload = {
        "incident_id": "INC-API-001",
        "agent_id": "triage_agent",
        "action": "EVALUATE_ALERT",
        "evidence_payload": {"confidence": 0.95, "verdict": "SUSPICIOUS"},
    }
    resp_app = await client.post("/api/v1/ledger/record", json=payload)
    assert resp_app.status_code == 201
    entry = resp_app.json()
    assert entry["index"] >= 1
    assert entry["incident_id"] == "INC-API-001"
    assert "signature" in entry

    # 2. Get records
    resp_list = await client.get("/api/v1/ledger/records?limit=10")
    assert resp_list.status_code == 200
    assert resp_list.json()["total_entries"] >= 2

    # 3. Verify ledger integrity
    resp_ver = await client.get("/api/v1/ledger/verify")
    assert resp_ver.status_code == 200
    ver_data = resp_ver.json()
    assert ver_data["is_valid"] is True
    assert ver_data["genesis_valid"] is True
    assert ver_data["hash_linkage_valid"] is True
    assert ver_data["signatures_valid"] is True


