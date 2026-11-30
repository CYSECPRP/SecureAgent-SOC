"""
API routes for Security Controls (SC1, SC2, SC3).
Exposes status, audit logs, and direct SC3 Memory Poisoning Guard validation endpoints.
"""

from fastapi import APIRouter, Query
from src.schemas.api_schemas import (
    MemoryWriteValidationRequest,
    MemoryWriteValidationResponse,
)
from src.security_controls.sc3_memory_guard import memory_guard
from src.utils.timing import ExecutionTimer

router = APIRouter(prefix="/security-controls", tags=["SecurityControls"])


@router.get("/status")
async def get_security_controls_status():
    """Returns active status and runtime metrics across SC1, SC2, and SC3."""
    timer = ExecutionTimer("security_controls_status")
    with timer.stage("collect_stats_ms"):
        stats = memory_guard.get_stats()
    return {
        "security_controls": {
            "SC1": {
                "name": "Input Sanitizer & Taint Tracker",
                "status": "ACTIVE",
                "mode": "dual_pass_spotlighting",
            },
            "SC2": {
                "name": "OPA Tool Authorizer & Taint Lineage",
                "status": "ACTIVE",
                "policies": ["tool_access", "taint_lineage"],
            },
            "SC3": {
                "name": "Memory Poisoning Guard",
                "status": "ACTIVE",
                "stats": stats,
            },
        },
        "execution_timings": timer.stop(),
    }


@router.post("/sc3/validate-write", response_model=MemoryWriteValidationResponse)
async def validate_memory_write(
    req: MemoryWriteValidationRequest,
) -> MemoryWriteValidationResponse:
    """Validate a candidate write against SC3 Memory Poisoning Guard invariants."""
    timer = ExecutionTimer("sc3_validate_write")
    with timer.stage("validate_invariants_ms"):
        res = memory_guard.validate_verdict_write(
            incident_id=req.incident_id,
            agent_role=req.agent_role,
            verdict=req.verdict,
            taint_score=req.taint_score,
            egs_score=req.egs_score,
            evidence_nodes=req.evidence_nodes,
            reasoning=req.reasoning,
            indicator_keys=req.indicator_keys,
            human_approved=req.human_approved,
            target_store=req.target_store,
        )
    rep = timer.stop()
    data = res.to_dict()
    data["execution_ms"] = rep["total_ms"]
    return MemoryWriteValidationResponse(**data)


@router.get("/sc3/audit")
async def get_sc3_audit_trail(limit: int = Query(50, ge=1, le=500)):
    """Returns recent SC3 memory-write validation and block events."""
    timer = ExecutionTimer("sc3_audit")
    with timer.stage("fetch_audit_ms"):
        stats = memory_guard.get_stats()
        audit_log = memory_guard.get_audit_log(limit=limit)
    return {
        "stats": stats,
        "audit_log": audit_log,
        "execution_timings": timer.stop(),
    }
