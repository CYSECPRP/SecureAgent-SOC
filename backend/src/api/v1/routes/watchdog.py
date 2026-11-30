from fastapi import APIRouter, Query
from src.schemas.api_schemas import WatchdogStatusResponse, WatchdogResetRequest
from src.background_methods.n3_agent_watchdog import agent_watchdog
from src.utils.timing import ExecutionTimer

router = APIRouter(tags=["N3-AgentWatchdog"])


@router.get("/watchdog/status", response_model=WatchdogStatusResponse)
async def get_watchdog_status(
    agent_id: str = Query(..., description="Agent role/id to inspect")
) -> WatchdogStatusResponse:
    timer = ExecutionTimer("watchdog_status")
    with timer.stage("check_pre_execution_ms"):
        status_obj = agent_watchdog.check_pre_execution(agent_id=agent_id, proposed_tool="status_check")
    rep = timer.stop()
    return WatchdogStatusResponse(
        agent_id=status_obj.agent_id,
        state=status_obj.state.value,
        total_invocations=status_obj.total_invocations,
        window_invocations=status_obj.window_invocations,
        is_safe=status_obj.is_safe,
        violation_reason=status_obj.violation_reason,
        execution_ms=rep["total_ms"],
    )


@router.post("/watchdog/record")
async def record_tool_invocation(
    agent_id: str,
    tool_name: str,
    token_count: int = 100,
    duration_ms: float = 50.0,
):
    timer = ExecutionTimer("watchdog_record")
    with timer.stage("check_pre_execution_ms"):
        status_obj = agent_watchdog.check_pre_execution(agent_id=agent_id, proposed_tool=tool_name)
    if not status_obj.is_safe:
        return {
            "status": "REJECTED_FROZEN",
            "is_safe": False,
            "reason": status_obj.violation_reason,
            "agent_state": status_obj.state.value,
            "execution_timings": timer.stop(),
        }

    with timer.stage("record_post_execution_ms"):
        agent_watchdog.record_post_execution(
            agent_id=agent_id,
            tool_name=tool_name,
            token_count=token_count,
            duration_ms=duration_ms,
        )
    return {
        "status": "RECORDED",
        "is_safe": True,
        "agent_state": status_obj.state.value,
        "window_invocations": status_obj.window_invocations + 1,
        "execution_timings": timer.stop(),
    }


@router.post("/watchdog/reset")
async def reset_watchdog(req: WatchdogResetRequest):
    timer = ExecutionTimer("watchdog_reset")
    with timer.stage("unfreeze_ms"):
        success = agent_watchdog.unfreeze_agent(
            agent_id=req.agent_id,
            admin_user=req.admin_user,
            reason=req.reason,
        )
    return {"agent_id": req.agent_id, "unfrozen": success, "execution_timings": timer.stop()}
