import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_websocket_clients_endpoint(client: AsyncClient):
    resp = await client.get("/api/v1/ws/clients")
    assert resp.status_code == 200
    data = resp.json()
    assert "active_clients" in data
    assert isinstance(data["active_clients"], int)

