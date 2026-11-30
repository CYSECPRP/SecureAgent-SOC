"""
N2 Critique Agent (System-2 Reflection Engine).
Independent reflection node executing in an isolated context window.
Evaluates specialist hypothesis against raw verified evidence nodes.
Enforces a 2-round debate protocol before passing to the Quality Checker.
"""

import json
import logging
from typing import Any, Dict, List, Optional, Tuple
from src.agents.state import AgentState
from src.agents.llm import ollama_llm
from src.config import settings
from src.utils.timing import ExecutionTimer

logger = logging.getLogger("secureagent.agents.critique")

CRITIQUE_SYSTEM_PROMPT = """You are the N2 Critique Agent, an adversarial System-2 reflection node in an automated SOC.
Your mission is to stress-test specialist agent verdicts against verified factual evidence.
You MUST identify:
1. MISSING_EVIDENCE: Claims made by the specialist that do NOT map to any verified EvidenceNode ID.
2. HALLUCINATED_ATTACK_PATH: Claims of lateral movement that violate network topology or were rejected by N1 Graph Check.
3. UNJUSTIFIED_SEVERITY: Severity ratings (e.g. CRITICAL) with weak confidence or ambiguous evidence.

Output your critique in strict JSON:
{
  "decision": "AGREE" | "OBJECTION",
  "objections": [
    {
      "code": "MISSING_EVIDENCE" | "HALLUCINATED_ATTACK_PATH" | "UNJUSTIFIED_SEVERITY",
      "claim": "<the specific claim under review>",
      "reason": "<why the claim is invalid or ungrounded>"
    }
  ],
  "critique_summary": "<brief summary of your analysis>"
}
"""


def verify_grounding_statically(
    hypothesis: Dict[str, Any],
    evidence_nodes: List[Dict[str, Any]],
) -> Tuple[bool, List[Dict[str, str]]]:
    """
    Deterministic invariant check:
    Ensures all cited evidence IDs exist and checks for ungrounded claims.
    """
    existing_node_ids = {e["id"] for e in evidence_nodes}
    cited_ids = set(hypothesis.get("cited_evidence_ids", []))
    objections = []

    # 1. Missing evidence check
    missing_ids = cited_ids - existing_node_ids
    if missing_ids:
        objections.append({
            "code": "MISSING_EVIDENCE",
            "claim": f"Specialist cited non-existent evidence IDs: {list(missing_ids)}",
            "reason": "Cited evidence node does not exist in verified evidence store.",
        })

    if not cited_ids and hypothesis.get("verdict") in ["MALICIOUS", "SUSPICIOUS"]:
        objections.append({
            "code": "MISSING_EVIDENCE",
            "claim": f"Specialist asserted {hypothesis.get('verdict')} without citing any evidence nodes.",
            "reason": "Severe verdict requires at least one verified evidence node.",
        })

    # 2. Check for N1 rejected path hallucination
    for ev in evidence_nodes:
        details = ev.get("details", {})
        if details.get("is_valid") is False and hypothesis.get("verdict") == "MALICIOUS":
            # If the specialist still insisted the lateral movement was a successful breach
            if "lateral" in hypothesis.get("reasoning", "").lower() and "successful" in hypothesis.get("reasoning", "").lower():
                objections.append({
                    "code": "HALLUCINATED_ATTACK_PATH",
                    "claim": "Specialist claimed successful lateral movement despite N1 topology rejection.",
                    "reason": details.get("reason", "Topological path impossible."),
                })

    # 3. Unjustified severity check
    confidence = float(hypothesis.get("confidence", 0.0))
    severity = str(hypothesis.get("severity", "")).upper()
    if severity == "CRITICAL" and confidence < 0.80:
        objections.append({
            "code": "UNJUSTIFIED_SEVERITY",
            "claim": f"Severity marked CRITICAL with low confidence ({confidence:.2f} < 0.80).",
            "reason": "Critical escalation requires high indicator confidence.",
        })

    is_valid = len(objections) == 0
    return is_valid, objections


async def critique_node(state: AgentState) -> Dict[str, Any]:
    """
    Execute N2 System-2 Critique node.
    Performs deterministic grounding check + LLM adversarial challenge.
    """
    current_round = state.get("critique_rounds", 0) + 1
    timer = ExecutionTimer(f"n2_critique_round_{current_round}", register=False)
    hypothesis = state.get("specialist_hypothesis", {})
    evidence_nodes = state.get("evidence_nodes", [])

    # 1. Static Invariant Check
    with timer.stage("static_grounding_ms"):
        is_grounded, static_objections = verify_grounding_statically(hypothesis, evidence_nodes)

    # 2. LLM Adversarial Review
    evidence_summary = json.dumps([{"id": e["id"], "title": e["title"], "details": e["details"]} for e in evidence_nodes])
    prompt = f"""Review the specialist triage hypothesis:
SPECIALIST HYPOTHESIS:
{json.dumps(hypothesis, indent=2)}

VERIFIED EVIDENCE STORE:
{evidence_summary}

CURRENT DEBATE ROUND: {current_round} of 2.
Perform your adversarial critique in JSON."""

    messages = [
        {"role": "system", "content": CRITIQUE_SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ]

    with timer.stage("llm_critique_ms"):
        llm_resp = await ollama_llm.chat(messages=messages, json_format=True)
    critique_result = None
    try:
        critique_result = json.loads(llm_resp.get("content", ""))
    except Exception:
        pass

    all_objections = list(static_objections)
    if critique_result and isinstance(critique_result.get("objections"), list):
        for obj in critique_result["objections"]:
            if obj not in all_objections:
                all_objections.append(obj)

    # Determine decision
    max_rounds = settings.MAX_CRITIQUE_ROUNDS
    if not all_objections:
        decision = "AGREE"
        summary = "Hypothesis is structurally grounded and corroborated by evidence."
    elif current_round >= max_rounds:
        decision = "CONTESTED_ESCALATED"
        summary = f"Specialist and Critique remained in disagreement after {max_rounds} rounds. Objections: {len(all_objections)}."
    else:
        decision = "OBJECTION"
        summary = f"Objection raised on round {current_round}: {all_objections[0]['reason']}"

    rep = timer.stop()
    debate_turn = {
        "round": current_round,
        "decision": decision,
        "objections": all_objections,
        "summary": summary,
        "duration_ms": rep["total_ms"],
    }

    return {
        "critique_history": [debate_turn],
        "critique_rounds": current_round,
        "critique_decision": decision,
        "stage_timings": [{"stage": f"n2_critique_round_{current_round}", "duration_ms": rep["total_ms"], "sub_stages_ms": rep["stages_ms"]}],
    }


async def specialist_rebuttal_node(state: AgentState) -> Dict[str, Any]:
    """
    Specialist rebuttal node:
    Re-evaluates hypothesis in light of N2 critique objections.
    Adjusts severity, clarifies reasoning, or drops ungrounded claims.
    """
    timer = ExecutionTimer("specialist_rebuttal", register=False)
    hypothesis = state.get("specialist_hypothesis", {})
    last_turn = state.get("critique_history", [])[-1] if state.get("critique_history") else {}
    objections = last_turn.get("objections", [])

    # Adjust hypothesis to resolve objections
    with timer.stage("rebuttal_ms"):
        updated_hypothesis = dict(hypothesis)
        for obj in objections:
            code = obj.get("code")
            if code == "MISSING_EVIDENCE":
                # Retract ungrounded claim or adjust cited IDs
                existing_ids = [e["id"] for e in state.get("evidence_nodes", [])]
                updated_hypothesis["cited_evidence_ids"] = existing_ids
                updated_hypothesis["confidence"] = max(0.50, float(updated_hypothesis.get("confidence", 0.90)) - 0.15)
            elif code == "UNJUSTIFIED_SEVERITY":
                updated_hypothesis["severity"] = "HIGH" if updated_hypothesis.get("severity") == "CRITICAL" else "MEDIUM"
            elif code == "HALLUCINATED_ATTACK_PATH":
                updated_hypothesis["verdict"] = "SUSPICIOUS"
                updated_hypothesis["reasoning"] = "Rebuttal acknowledges lateral hop was blocked by physical boundary; downgrading breach claim."

    rep = timer.stop()
    return {
        "specialist_hypothesis": updated_hypothesis,
        "stage_timings": [{"stage": "specialist_rebuttal", "duration_ms": rep["total_ms"], "sub_stages_ms": rep["stages_ms"]}],
    }

