import sys
from pathlib import Path

backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import logging
import time
from contextlib import asynccontextmanager
from typing import AsyncGenerator
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from src.config import settings
from src.storage.postgres_db import init_db
from src.storage.redis_cache import get_redis_client, close_redis
from src.storage.qdrant_vector import init_qdrant_collections, close_qdrant
from src.api.auth import websocket_key_ok
from src.api.v1.router import api_v1_router
from src.api.v1.websocket import ws_manager
from src.utils.timing import timing_registry

logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("secureagent.main")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Initializing SecureAgent-SOC services...")
    if not settings.api_keys:
        logger.warning("API_KEYS is empty: the API accepts requests without a key. Set API_KEYS before exposing it.")
    # Production runs Alembic migrations instead of creating tables here.
    if settings.AUTO_CREATE_TABLES:
        try:
            await init_db()
        except Exception as e:
            logger.warning(f"Database deferred: {e}")
    try:
        redis = await get_redis_client()
        await redis.ping()
        logger.info("Redis cache verified.")
    except Exception as e:
        logger.warning(f"Redis deferred: {e}")
    try:
        await init_qdrant_collections()
    except Exception as e:
        logger.warning(f"Qdrant deferred: {e}")
    try:
        from src.security_controls.opa_client import opa_client
        await opa_client.load_policies_if_needed()
    except Exception as e:
        logger.warning(f"OPA policy loader deferred: {e}")
    logger.info("SecureAgent-SOC initialization sequence complete.")
    yield
    from src.api.v1.routes.alerts import cancel_background_swarm_tasks
    await cancel_background_swarm_tasks()
    await close_redis()
    await close_qdrant()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Automated Multi-Agent SOC Framework",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def runtime_profiling_middleware(request: Request, call_next):
    """Measures total HTTP request execution time and exposes X-Execution-Time-Ms header."""
    t0 = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    response.headers["X-Execution-Time-Ms"] = f"{elapsed_ms:.3f}"
    timing_registry.record(
        f"http:{request.method} {request.url.path}",
        {"total_ms": elapsed_ms, "stages_ms": {"http_handler_ms": elapsed_ms}},
    )
    logger.info(
        "[HTTP RUNTIME] %s %s -> %s in %.2fms",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response


app.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)


@app.websocket("/ws/soc-feed")
async def websocket_soc_feed(websocket: WebSocket):
    """Live WebSocket feed streaming telemetry and triage events to frontend console."""
    if not websocket_key_ok(websocket):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await websocket.send_json({"type": "PONG", "payload": data})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket client disconnected: {e}")
        ws_manager.disconnect(websocket)


@app.get("/", tags=["System"])
async def root() -> JSONResponse:
    t0 = time.perf_counter()
    payload = {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "docs_url": "/docs",
        "health_url": f"{settings.API_V1_PREFIX}/health",
        "timings_url": f"{settings.API_V1_PREFIX}/system/timings",
        "background_methods": [
            "N1_Graph_Check",
            "N2_Critique_Agent",
            "N3_Agent_Watchdog",
            "N4_Signed_Evidence_Ledger",
            "N5_Auto_Rule_Generator",
        ],
        "security_controls": [
            "SC1_Input_Sanitizer",
            "SC2_OPA_Tool_Authorizer",
            "SC3_Memory_Poisoning_Guard",
        ],
    }
    payload["execution_ms"] = round((time.perf_counter() - t0) * 1000.0, 3)
    return JSONResponse(content=payload)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "src.main:app",
        host=settings.BACKEND_HOST,
        port=settings.BACKEND_PORT,
        reload=settings.DEBUG,
    )
