"""
Quality Checker Agent Node.
Calculates Evidence Grounding Score (EGS = 1.0 DAG Invariant),
evaluates critique consensus, assigns Autonomy Gate Level,
and commits final forensic verdict to the N4 Signed Evidence Ledger.
"""

import json
import logging
from typing import Any, Dict, List, Optional
from src.agents.state import AgentState
from src.config import settings
from src.background_methods.n4_evidence_ledger import evidence_ledger
from src.governance.autonomy_gate import autonomy_gate
from src.governance.trust_manager import trust_manager
from src.security_controls.sc3_memory_guard import memory_guard
from src.utils.timing import ExecutionTimer, timing_registry

logger = logging.getLogger("secureagent.agents.quality_checker")


def calculate_egs(hypothesis: Dict[str, Any], evidence_nodes: List[Dict[str, Any]]) -> float:
    """
    Deterministic Evidence Grounding Score (EGS):
    EGS = |E_verified ∩ E_cited| / |E_cited|
    """
    cited_ids = set(hypothesis.get("cited_evidence_ids", []))
    if not cited_ids:
        # If verdict is BENIGN with no claims, perfectly grounded (EGS = 1.0)
        # If verdict is MALICIOUS/SUSPICIOUS without citations, ungrounded (EGS = 0.0)
        verdict = hypothesis.get("verdict", "BENIGN")
        return 1.0 if verdict == "BENIGN" else 0.0

    verified_ids = {e["id"] for e in evidence_nodes if e.get("is_verified", True)}
    intersection = cited_ids.intersection(verified_ids)
    egs = len(intersection) / len(cited_ids)
    return round(egs, 3)


async def quality_checker_node(state: AgentState) -> Dict[str, Any]:
    """Execute Quality Checker node."""
    timer = ExecutionTimer("quality_checker", register=False)
    incident_id = state["incident_id"]
    assigned_specialist = state.get("assigned_specialist", "triage_agent")
    hypothesis = state.get("specialist_hypothesis", {})
    evidence_nodes = state.get("evidence_nodes", [])
    critique_decision = state.get("critique_decision", "AGREE")
    taint_score = state.get("taint_score", 0.0)

    # 1. Compute EGS
    with timer.stage("egs_calculation_ms"):
        egs = calculate_egs(hypothesis, evidence_nodes)
        is_grounded = (egs == 1.0)

    # 2. Determine final verdict & continuous Autonomy Evaluation Index (AEI)
    raw_verdict = hypothesis.get("verdict", "SUSPICIOUS")
    confidence = float(hypothesis.get("confidence", 0.85))
    entropy = round(max(0.0, min(1.0, 1.0 - confidence)), 4)
    asset_criticality = float(state.get("asset_criticality", 0.20))
    is_critical_action = (taint_score > settings.TAINT_CONTAINMENT_THRESHOLD) or (raw_verdict in ["MALICIOUS", "CRITICAL"])
    trust_score = trust_manager.get_trust_score(assigned_specialist)

    # Evaluate dynamic mathematical governance gate
    with timer.stage("aei_gate_ms"):
        if not is_grounded:
            final_verdict = "REJECTED_UNGROUNDED"
            confidence = 0.10
            requires_human = True
            autonomy_level = 0
            reasoning = f"Deterministic Invariant Violation: EGS = {egs} < 1.0. Triage claims lacked verified evidence."
            aei_res = autonomy_gate.evaluate_governance(
                agent_role=assigned_specialist,
                trust_score=trust_score,
                entropy=0.90,
                asset_criticality=asset_criticality,
                is_critical_action=True,
            )
        elif critique_decision == "CONTESTED_ESCALATED":
            final_verdict = raw_verdict
            requires_human = True
            autonomy_level = 2
            reasoning = "Specialist-Critique consensus failed after debate rounds. Escalated for human analyst validation."
            aei_res = autonomy_gate.evaluate_governance(
                agent_role=assigned_specialist,
                trust_score=trust_score,
                entropy=0.60,
                asset_criticality=asset_criticality,
                is_critical_action=False,
            )
        else:
            aei_res = autonomy_gate.evaluate_governance(
                agent_role=assigned_specialist,
                trust_score=trust_score,
                entropy=entropy,
                asset_criticality=asset_criticality,
                is_critical_action=is_critical_action,
            )
            final_verdict = raw_verdict
            tier_str = aei_res.autonomy_level.value
            autonomy_map = {"L0": 0, "L1": 1, "L2": 2, "L3": 3, "L4": 4}
            autonomy_level = autonomy_map.get(tier_str, 2)
            requires_human = (autonomy_level >= 2) or (raw_verdict in ["MALICIOUS", "CRITICAL"])
            reasoning = aei_res.explanation

    # 2b. SC3 Memory Poisoning Guard write-time validation
    with timer.stage("sc3_memory_guard_ms"):
        sc3_res = memory_guard.validate_verdict_write(
            incident_id=incident_id,
            agent_role=assigned_specialist,
            verdict=final_verdict,
            taint_score=taint_score,
            egs_score=egs,
            evidence_nodes=evidence_nodes,
            reasoning=str(hypothesis.get("reasoning", "")) or reasoning,
            human_approved=False,
            target_store="agent_swarm_verdict",
        )
        if not sc3_res.allowed:
            logger.warning(f"SC3 blocked memory write for {incident_id}: {sc3_res.reason}")
            if final_verdict != "REJECTED_UNGROUNDED":
                final_verdict = "BLOCKED_MEMORY_POISONING"
            requires_human = True
            autonomy_level = 4
            reasoning = f"{reasoning} | SC3_BLOCKED ({sc3_res.violation_code}): {sc3_res.reason}"

    # 3. Log final audit decision into N4 Signed Evidence Ledger
    with timer.stage("n4_ledger_ms"):
        try:
            evidence_ledger.append_entry(
                incident_id=incident_id,
                agent_id="quality_checker",
                action="FINALIZE_INCIDENT_VERDICT",
                evidence_payload={
                    "specialist": assigned_specialist,
                    "final_verdict": final_verdict,
                    "confidence": confidence,
                    "egs_score": egs,
                    "is_grounded": is_grounded,
                    "autonomy_level": autonomy_level,
                    "aei_score": aei_res.aei_score,
                    "critique_decision": critique_decision,
                    "sc3_allowed": sc3_res.allowed,
                    "sc3_status": sc3_res.status,
                    "reasoning": reasoning,
                },
            )
        except Exception as e:
            logger.warning(f"Quality Checker failed to log to N4 Ledger: {e}")

    qc_rep = timer.stop()
    qc_stage = {"stage": "quality_checker", "duration_ms": qc_rep["total_ms"], "sub_stages_ms": qc_rep["stages_ms"]}
    prior_stages = list(state.get("stage_timings", [])) + [qc_stage]
    swarm_stages_ms = {s["stage"]: s["duration_ms"] for s in prior_stages if "stage" in s}
    swarm_total_ms = round(sum(float(s.get("duration_ms", 0.0)) for s in prior_stages), 3)
    swarm_report = {
        "operation": "agent_swarm_pipeline",
        "total_ms": swarm_total_ms,
        "total_seconds": round(swarm_total_ms / 1000.0, 4),
        "stages_ms": swarm_stages_ms,
        "detailed_stages": prior_stages,
    }
    timing_registry.record("agent_swarm_pipeline", swarm_report)

    # #region agent log
    from src._agent_debug import agent_dbg
    agent_dbg(
        "quality_checker.py:quality_checker_node",
        "quality checker dynamic governance decision",
        {
            "incident_id": incident_id,
            "autonomy_gate_called": True,
            "local_autonomy_level": autonomy_level,
            "aei_score": aei_res.aei_score,
            "requires_human": requires_human,
            "egs": egs,
            "final_verdict": final_verdict,
            "n4_append_attempted": True,
            "sc3_allowed": sc3_res.allowed,
            "swarm_total_ms": swarm_total_ms,
        },
        "H3",
    )
    # #endregion

    return {
        "evidence_grounding_score": egs,
        "is_grounded": is_grounded,
        "final_verdict": final_verdict,
        "confidence": confidence,
        "entropy_score": entropy,
        "autonomy_level": autonomy_level,
        "aei_score": aei_res.aei_score,
        "action_recommendation": aei_res.action_recommendation,
        "requires_human_approval": requires_human,
        "reasoning": reasoning,
        "memory_guard_allowed": sc3_res.allowed,
        "memory_guard": sc3_res.to_dict(),
        "stage_timings": [qc_stage],
        "execution_timings": swarm_report,
    }
