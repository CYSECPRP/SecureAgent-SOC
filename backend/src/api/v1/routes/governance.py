import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_db
from src.api.v1.websocket import ws_manager
from src.background_methods.n3_agent_watchdog import agent_watchdog
from src.governance.autonomy_gate import autonomy_gate
from src.governance.trust_manager import trust_manager
from src.governance.lora_collector import lora_collector
from src.governance.xai_dag import incident_dag_cache, generate_dynamic_dag_from_alert
from src.security_controls.sc3_memory_guard import MemoryPoisoningError, memory_guard
from src.utils.timing import ExecutionTimer

logger = logging.getLogger("secureagent.governance.routes")
router = APIRouter(prefix="/governance", tags=["Governance"])


class AEIEvaluateRequest(BaseModel):
    agent_role: str = "triage_agent"
    confidence: float = 0.85
    entropy: float = 0.15
    asset_criticality: float = 0.20
    is_critical_action: bool = False


class AnalystFeedbackRequest(BaseModel):
    incident_id: str
    verdict: str
    agent_role: Optional[str] = "triage_agent"
    is_override: Optional[bool] = None
    approved_action: Optional[str] = None
    feedback: Optional[str] = None
    feedback_notes: Optional[str] = None
    analyst_name: Optional[str] = "Lead SOC Analyst"
    agent_hypothesis: Optional[str] = None
    raw_alert_input: Optional[Dict[str, Any]] = None


@router.post("/aei/evaluate")
async def evaluate_aei(req: AEIEvaluateRequest):
    """Evaluates the Autonomy Evaluation Index (AEI) and maps to autonomy tiers L1-L4."""
    timer = ExecutionTimer("governance_aei_evaluate")
    with timer.stage("trust_lookup_ms"):
        trust = trust_manager.get_trust_score(req.agent_role)
    with timer.stage("aei_compute_ms"):
        result = autonomy_gate.evaluate_governance(
            agent_role=req.agent_role,
            trust_score=trust,
            entropy=req.entropy,
            asset_criticality=req.asset_criticality,
            is_critical_action=req.is_critical_action,
        )
    return {
        "agent_role": req.agent_role,
        "aei_score": result.aei_score,
        "autonomy_level": result.autonomy_level.value,
        "action_recommendation": result.action_recommendation,
        "explanation": result.explanation,
        "trust_score": result.trust_score,
        "entropy": result.entropy,
        "asset_criticality": result.asset_criticality,
        "is_critical_action": result.is_critical_action,
        "execution_timings": timer.stop(),
    }


@router.post("/feedback", status_code=201)
async def submit_feedback(req: AnalystFeedbackRequest):
    """Calibrates agent historical trust using Asymmetric EMA: decay=0.20, reward=0.02."""
    timer = ExecutionTimer("governance_feedback")
    is_override = req.is_override if req.is_override is not None else (req.verdict.upper() == "OVERRIDE")
    notes = req.feedback_notes or req.feedback or ""

    agent_hyp = req.agent_hypothesis
    if not agent_hyp:
        dag = incident_dag_cache.get(req.incident_id)
        if dag and "nodes" in dag:
            for n in dag["nodes"]:
                if n.get("data", {}).get("nodeType") == "claim" or n.get("id", "").startswith("C"):
                    agent_hyp = n.get("data", {}).get("label")
                    break
    if not agent_hyp:
        agent_hyp = f"Automated specialist hypothesis for incident {req.incident_id}"

    with timer.stage("sc3_and_lora_record_ms"):
        try:
            lora_collector.record_feedback(
                incident_id=req.incident_id,
                agent_role=req.agent_role,
                raw_alert_input=req.raw_alert_input or {"incident_id": req.incident_id},
                agent_hypothesis=agent_hyp,
                analyst_verdict=f"VERDICT: {req.verdict}. RATIONALE: {notes}",
                analyst_notes=notes,
                is_override=is_override,
                analyst_name=req.analyst_name if req.analyst_name is not None else "Lead SOC Analyst",
            )
        except MemoryPoisoningError as exc:
            timer.stop()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=str(exc),
            )

    with timer.stage("trust_update_ms"):
        if is_override:
            new_trust = trust_manager.record_override(req.agent_role)
        else:
            new_trust = trust_manager.record_confirmation(req.agent_role)

    return {
        "status": "RECORDED",
        "incident_id": req.incident_id,
        "agent_role": req.agent_role,
        "is_override": is_override,
        "verdict": req.verdict,
        "new_trust_score": round(new_trust, 4),
        "recorded_at": datetime.now(timezone.utc).isoformat(),
        "analyst": req.analyst_name,
        "execution_timings": timer.stop(),
    }


@router.get("/trust")
async def get_trust_scores():
    """Returns dynamic trust scores and watchdog activity stats across the specialist swarm."""
    timer = ExecutionTimer("governance_trust")
    with timer.stage("collect_trust_and_watchdog_ms"):
        scores = trust_manager.get_all_trust_scores()
        swarm_trust = []
        for k, v in scores.items():
            state = agent_watchdog.get_agent_state(k)
            total_inv = agent_watchdog.get_total_invocations(k)
            is_frozen = (state.value == "FROZEN")
            swarm_trust.append({
                "agent_role": k,
                "trust_score": v,
                "total_invocations": total_inv,
                "is_frozen": is_frozen,
            })

    return {
        "trust_scores": scores,
        "swarm_trust": swarm_trust,
        "execution_timings": timer.stop(),
    }


@router.get("/xai-dag/{incident_id}")
async def get_xai_dag(incident_id: str, db: AsyncSession = Depends(get_db)):
    """Returns bipartite DAG for React Flow visualization, resolving dynamically from cache or DB."""
    timer = ExecutionTimer("governance_xai_dag")
    if incident_id in incident_dag_cache:
        cached = dict(incident_dag_cache[incident_id])
        cached["execution_timings"] = timer.stop()
        return cached

    clean_id = incident_id.replace("INC-", "")
    try:
        from src.schemas.orm_tables import AlertModel
        with timer.stage("db_lookup_ms"):
            stmt = select(AlertModel).where(
                (AlertModel.id == clean_id) | 
                (AlertModel.id == incident_id) | 
                (AlertModel.incident_id == incident_id) |
                (AlertModel.incident_id == clean_id)
            )
            res = await db.execute(stmt)
            alert = res.scalars().first()
        if alert:
            with timer.stage("build_dag_ms"):
                dag = generate_dynamic_dag_from_alert(
                    incident_id=incident_id,
                    source=alert.source.value if hasattr(alert.source, "value") else str(alert.source),
                    raw_payload=alert.raw_payload or {},
                    normalized_data=alert.normalized_data or {},
                    taint_score=alert.taint_score or 0.0,
                    severity=alert.severity.value if hasattr(alert.severity, "value") else str(alert.severity),
                    source_ip=alert.source_ip,
                    destination_ip=alert.destination_ip,
                    user_account=alert.user_account,
                    hostname=alert.hostname,
                )
            with timer.stage("sc3_validate_dag_ms"):
                dag_guard = memory_guard.validate_dag_write(
                    incident_id=incident_id,
                    xai_dag=dag,
                    taint_score=float(alert.taint_score or 0.0),
                )
                if dag_guard.allowed:
                    incident_dag_cache[incident_id] = dag
            dag["execution_timings"] = timer.stop()
            return dag
    except Exception as e:
        logger.warning(f"DB lookup failed for incident {incident_id} DAG: {e}")

    # Fallback: construct fully dynamic DAG derived from incident_id parameters
    with timer.stage("build_fallback_dag_ms"):
        dag = generate_dynamic_dag_from_alert(
            incident_id=incident_id,
            source="telemetry",
            raw_payload={"incident_id": incident_id},
            normalized_data={"incident_id": incident_id},
            taint_score=0.1,
        )
    with timer.stage("sc3_validate_dag_ms"):
        dag_guard = memory_guard.validate_dag_write(
            incident_id=incident_id,
            xai_dag=dag,
            taint_score=0.1,
        )
        if dag_guard.allowed:
            incident_dag_cache[incident_id] = dag
    dag["execution_timings"] = timer.stop()
    return dag
