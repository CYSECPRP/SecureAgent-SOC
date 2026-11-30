import pytest
import httpx
from src.main import app

@pytest.mark.asyncio
async def test_rule_generation_backtest_deploy():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Generate Trinity rule
        resp_gen = await client.post(
            "/api/v1/rules/generate",
            json={
                "incident_id": "INC-RULE-001",
                "iocs": {"c2_ip": "198.51.100.23", "hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"},
                "rule_type": "sigma",
            },
        )
        assert resp_gen.status_code == 200
        rule_data = resp_gen.json()
        assert "rule_content" in rule_data

        # 2. Backtest rule
        resp_bt = await client.post(
            "/api/v1/rules/backtest",
            json={
                "rule_id": rule_data["id"],
                "rule_content": rule_data["rule_content"],
                "rule_type": "sigma",
            },
        )
        assert resp_bt.status_code == 200
        assert "passed_threshold" in resp_bt.json()

        # 3. Deploy rule
        resp_dep = await client.post(
            "/api/v1/rules/deploy",
            json={"rule_id": rule_data["id"], "target_engine": "wazuh"},
        )
        assert resp_dep.status_code == 200
        assert resp_dep.json()["status"] == "DEPLOYED"
