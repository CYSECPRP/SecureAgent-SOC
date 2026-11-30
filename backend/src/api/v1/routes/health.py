import time
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
import redis.asyncio as aioredis
from qdrant_client import AsyncQdrantClient

from src.config import settings
from src.api.deps import get_db, get_redis, get_vector_db
from src.schemas.api_schemas import HealthCheckResponse, ServiceHealth

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthCheckResponse, status_code=status.HTTP_200_OK)
async def health_check(
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
    vector_db: AsyncQdrantClient = Depends(get_vector_db),
) -> HealthCheckResponse:
    t_total = time.perf_counter()
    services = {}

    t0 = time.perf_counter()
    try:
        await db.execute(text("SELECT 1"))
        services["postgresql"] = ServiceHealth(status="healthy", latency_ms=round((time.perf_counter() - t0) * 1000, 2))
    except Exception as e:
        services["postgresql"] = ServiceHealth(status="unhealthy", details=str(e))

    t0 = time.perf_counter()
    try:
        await redis.ping()
        services["redis"] = ServiceHealth(status="healthy", latency_ms=round((time.perf_counter() - t0) * 1000, 2))
    except Exception as e:
        services["redis"] = ServiceHealth(status="unhealthy", details=str(e))

    t0 = time.perf_counter()
    try:
        await vector_db.get_collections()
        services["qdrant"] = ServiceHealth(status="healthy", latency_ms=round((time.perf_counter() - t0) * 1000, 2))
    except Exception as e:
        services["qdrant"] = ServiceHealth(status="degraded", details=str(e))

    overall = "healthy"
    if any(s.status == "unhealthy" for s in services.values()):
        overall = "unhealthy"
    elif any(s.status == "degraded" for s in services.values()):
        overall = "degraded"

    return HealthCheckResponse(
        status=overall,
        timestamp=datetime.now(timezone.utc),
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        services=services,
        total_ms=round((time.perf_counter() - t_total) * 1000.0, 2),
    )
