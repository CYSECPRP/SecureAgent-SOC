from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
import redis.asyncio as aioredis

from src.api.deps import get_db, get_redis
from src.schemas.api_schemas import AlertCreate, AlertIngestResponse
from src.pipelines.ingestion_pipeline import IngestionPipeline
from src.api.v1.websocket import ws_manager

router = APIRouter(tags=["Ingestion"])


@router.post("/ingest", response_model=AlertIngestResponse, status_code=status.HTTP_201_CREATED)
async def ingest_alert(
    alert_in: AlertCreate,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
) -> AlertIngestResponse:
    res = await IngestionPipeline.process(alert_in=alert_in, db=db, redis=redis)
    try:
        await ws_manager.broadcast_soc_event("ALERT_RECEIVED", {
            "id": res.id,
            "source": alert_in.source.value,
            "severity": alert_in.severity.value if alert_in.severity else "medium",
            "taint_score": res.taint_score,
            "is_injection_detected": res.is_injection_detected,
            "is_duplicate": res.is_duplicate,
        })
    except Exception:
        pass
    return res
