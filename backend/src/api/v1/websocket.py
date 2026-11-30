"""
backend/src/api/v1/websocket.py
WebSocket Manager for Real-Time Telemetry and Agent Reasoning Broadcast.
Provides live event dispatching to the Blue-Team Analyst Dashboard.
"""

import json
import logging
from typing import List, Dict, Any
from fastapi import WebSocket

logger = logging.getLogger("secureagent.websocket")


class ConnectionManager:
    """Manages active WebSocket connections from analyst consoles."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Total active: {len(self.active_connections)}")
        # Send initial welcome packet
        await websocket.send_json({
            "type": "SYSTEM_CONNECTED",
            "message": "Connected to SecureAgent-SOC live telemetry stream",
            "active_clients": len(self.active_connections),
        })

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket client disconnected. Total active: {len(self.active_connections)}")

    async def broadcast(self, message: Dict[str, Any]):
        """Broadcast JSON message to all connected clients."""
        if not self.active_connections:
            return
        dead_connections = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.warning(f"Error sending to WebSocket client: {e}")
                dead_connections.append(connection)

        for dead in dead_connections:
            self.disconnect(dead)

    async def broadcast_soc_event(self, event_type: str, data: Dict[str, Any]):
        """Helper to broadcast standard SOC event envelope."""
        packet = {
            "type": event_type,
            "data": data,
        }
        await self.broadcast(packet)


ws_manager = ConnectionManager()

