"""Master API v1 Pipeline Assembler."""

from fastapi import APIRouter, Depends

from src.api.auth import require_api_key
from src.api.rate_limit import limit_ingest_rate
from src.api.v1.routes.health import router as health_router
from src.api.v1.routes.ingestion import router as ingestion_router
from src.api.v1.routes.alerts import router as alerts_router
from src.api.v1.routes.sse import router as sse_router
from src.api.v1.routes.watchdog import router as watchdog_router
from src.api.v1.routes.ledger import router as ledger_router
from src.api.v1.routes.governance import router as governance_router
from src.api.v1.routes.rules import router as rules_router
from src.api.v1.routes.ws import router as ws_router
from src.api.v1.routes.security_controls import router as security_controls_router
from src.api.v1.routes.system import router as system_router

# When API_KEYS is set, every route except /health needs the X-API-Key header.
protected = [Depends(require_api_key)]

api_v1_pipeline = APIRouter()

api_v1_pipeline.include_router(health_router)
api_v1_pipeline.include_router(ingestion_router, dependencies=[*protected, Depends(limit_ingest_rate)])
api_v1_pipeline.include_router(alerts_router, dependencies=protected)
api_v1_pipeline.include_router(sse_router, dependencies=protected)
api_v1_pipeline.include_router(watchdog_router, dependencies=protected)
api_v1_pipeline.include_router(ledger_router, dependencies=protected)
api_v1_pipeline.include_router(governance_router, dependencies=protected)
api_v1_pipeline.include_router(rules_router, dependencies=protected)
# The WebSocket checks the key itself: browsers cannot send headers when opening one.
api_v1_pipeline.include_router(ws_router)
api_v1_pipeline.include_router(security_controls_router, dependencies=protected)
api_v1_pipeline.include_router(system_router, dependencies=protected)
