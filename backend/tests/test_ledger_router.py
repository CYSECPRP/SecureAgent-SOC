import pytest
import httpx
from src.main import app

@pytest.mark.asyncio
async def test_ledger_record_and_verify():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Append record
        resp = await client.post(
            "/api/v1/ledger/record",
            json={
                "incident_id": "INC-TEST-001",
                "agent_id": "test_agent",
                "action": "TEST_ACTION",
                "evidence_payload": {"finding": "sample"},
            },
        )
        assert resp.status_code == 201
        entry = resp.json()
        assert "signature" in entry
        assert "current_hash" in entry

        # Verify chain integrity
        resp_v = await client.get("/api/v1/ledger/verify")
        assert resp_v.status_code == 200
        assert resp_v.json()["is_valid"] is True
