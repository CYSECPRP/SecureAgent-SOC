import pytest
import httpx
from src.main import app

@pytest.mark.asyncio
async def test_sse_validate_path_valid():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Valid path: bastion jumpbox -> database tier
        resp = await client.post(
            "/api/v1/sse/validate-path",
            json={"source": "10.0.4.50", "destination": "10.0.3.50", "protocol": "TCP"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["is_valid"] is True
        assert data["status"] == "VERIFIED"

@pytest.mark.asyncio
async def test_sse_validate_path_prohibited_hop():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Forbidden hop: DMZ web -> database directly
        resp = await client.post(
            "/api/v1/sse/validate-path",
            json={"source": "10.0.1.10", "destination": "10.0.3.50"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["is_valid"] is False
        assert "DIRECT_DMZ_TO_DB_PROHIBITED" in data["violation_code"]
