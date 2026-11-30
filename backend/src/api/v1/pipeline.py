"""Master API v1 Pipeline Assembler."""

from fastapi import APIRouter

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

api_v1_pipeline = APIRouter()

api_v1_pipeline.include_router(health_router)
api_v1_pipeline.include_router(ingestion_router)
api_v1_pipeline.include_router(alerts_router)
api_v1_pipeline.include_router(sse_router)
api_v1_pipeline.include_router(watchdog_router)
api_v1_pipeline.include_router(ledger_router)
api_v1_pipeline.include_router(governance_router)
api_v1_pipeline.include_router(rules_router)
api_v1_pipeline.include_router(ws_router)
api_v1_pipeline.include_router(security_controls_router)
api_v1_pipeline.include_router(system_router)
