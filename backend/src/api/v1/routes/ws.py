"""
backend/src/api/v1/routes/ws.py
WebSocket API endpoint for live SOC dashboard streaming.
"""

import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from src.api.auth import websocket_key_ok
from src.api.v1.websocket import ws_manager

logger = logging.getLogger("secureagent.routes.ws")
router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws/soc-feed")
async def soc_feed_websocket(websocket: WebSocket):
    """
    WebSocket endpoint streaming live events to the Stage 5 Analyst Dashboard:
    - ALERT_RECEIVED
    - AGENT_STEP
    - CRITIQUE_DEBATE
    - VERDICT_FINALIZED
    - LEDGER_COMMITTED
    """
    if not websocket_key_ok(websocket):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep-alive / message loop
            data = await websocket.receive_text()
            # Echo ping/pong or client action
            await websocket.send_json({"type": "PONG", "payload": data})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket connection encountered error: {e}")
        ws_manager.disconnect(websocket)


@router.get("/ws/clients", tags=["WebSocket"])
async def get_active_ws_clients():
    """Return number of connected analyst dashboard WebSocket clients."""
    return {"active_clients": len(ws_manager.active_connections)}

