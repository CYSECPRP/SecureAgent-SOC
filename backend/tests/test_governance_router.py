import pytest
import httpx
from src.main import app

@pytest.mark.asyncio
async def test_governance_trust_and_feedback():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Query trust scores
        resp = await client.get("/api/v1/governance/trust")
        assert resp.status_code == 200
        data = resp.json()
        assert "trust_scores" in data

        # 2. Evaluate AEI
        resp_aei = await client.post(
            "/api/v1/governance/aei/evaluate",
            json={"agent_role": "triage_agent", "confidence": 0.88, "entropy": 0.12, "asset_criticality": 0.3},
        )
        assert resp_aei.status_code == 200
        assert "aei_score" in resp_aei.json()

        # 3. Submit analyst feedback
        resp_fb = await client.post(
            "/api/v1/governance/feedback",
            json={"incident_id": "INC-TEST-99", "verdict": "CONFIRM"},
        )
        assert resp_fb.status_code == 201
        assert resp_fb.json()["status"] == "RECORDED"
