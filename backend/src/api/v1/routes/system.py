"""System telemetry and runtime execution profiler endpoints."""

from typing import Optional
from fastapi import APIRouter, Query
from src.utils.timing import timing_registry

router = APIRouter(prefix="/system", tags=["System"])


@router.get("/timings")
async def get_execution_timings(
    limit: int = Query(50, ge=1, le=200),
    operation: Optional[str] = Query(None, description="Optional operation filter"),
):
    """
    Returns per-operation execution time aggregates (avg/min/max/last ms)
    and recent execution breakdowns across pipelines, agents, tools, and HTTP requests.
    """
    return {
        "summary_by_operation": timing_registry.get_summary(),
        "recent_executions": timing_registry.get_recent(limit=limit, operation=operation),
    }
