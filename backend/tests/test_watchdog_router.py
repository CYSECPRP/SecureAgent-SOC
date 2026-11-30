import pytest
import httpx
from src.main import app

@pytest.mark.asyncio
async def test_watchdog_status_and_record():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Check active status
        resp = await client.get("/api/v1/watchdog/status?agent_id=test_agent")
        assert resp.status_code == 200
        assert resp.json()["state"] == "ACTIVE"

        # Record a tool invocation
        resp2 = await client.post(
            "/api/v1/watchdog/record?agent_id=test_agent&tool_name=query_tool&token_count=50"
        )
        assert resp2.status_code == 200
        assert resp2.json()["is_safe"] is True
