"""
Threat Intelligence Specialist Agent Node.
Queries Feodo C2 blocklists, MITRE ATT&CK enterprise tactics, and correlates adversary campaigns.
"""

import json
import logging
from typing import Any, Dict, List
from src.agents.state import AgentState
from src.agents.llm import ollama_llm
from src.tools import get_tools_for_role, execute_secure_tool
from src.utils.timing import ExecutionTimer

logger = logging.getLogger("secureagent.agents.threat_intel")

SYSTEM_PROMPT = """You are the Threat Intelligence Specialist Agent in an automated SOC triage pipeline.
You investigate external indicators, check active C2 blocklists, map techniques to MITRE ATT&CK,
and attribute malicious activity to threat actor campaigns.
Use your tools: query_feodo_c2, query_mitre_attack, correlate_campaign, query_threat_intel.

Output your verdict in strict JSON format:
{
  "verdict": "MALICIOUS" | "SUSPICIOUS" | "BENIGN",
  "confidence": <float 0.0 to 1.0>,
  "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "reasoning": "<justification citing evidence>",
  "cited_evidence_ids": ["<list of EvidenceNode IDs>"],
  "mitre_technique": "T1071" | "T1105"
}
"""


async def threat_intel_specialist_node(state: AgentState) -> Dict[str, Any]:
    timer = ExecutionTimer("specialist:threat_intel_agent", register=False)
    agent_role = "threat_intel_agent"
    incident_id = state["incident_id"]
    taint_score = state.get("taint_score", 0.0)
    raw_payload = state.get("raw_payload", {})

    available_tools = get_tools_for_role(agent_role)
    evidence_nodes: List[Dict[str, Any]] = []

    target_ip = (
        raw_payload.get("destination_ip")
        or raw_payload.get("source_ip")
        or raw_payload.get("ip")
        or (raw_payload.get("indicators", [{}])[0].get("ip") if isinstance(raw_payload.get("indicators"), list) and raw_payload.get("indicators") else None)
        or "0.0.0.0"
    )

    with timer.stage("tools_ms"):
        # 1. Query Feodo C2 blocklist
        feodo_def = available_tools["query_feodo_c2"]
        f_res = await execute_secure_tool(
            agent_role=agent_role,
            tool_name="query_feodo_c2",
            tool_func=feodo_def.func,
            params={"ip": target_ip},
            taint_score=taint_score,
            incident_id=incident_id,
        )
        if f_res.success and f_res.evidence_node:
            evidence_nodes.append(f_res.evidence_node.to_dict())

        # 2. Correlate campaign
        camp_def = available_tools["correlate_campaign"]
        c_res = await execute_secure_tool(
            agent_role=agent_role,
            tool_name="correlate_campaign",
            tool_func=camp_def.func,
            params={"indicator": target_ip},
            taint_score=taint_score,
            incident_id=incident_id,
        )
        if c_res.success and c_res.evidence_node:
            evidence_nodes.append(c_res.evidence_node.to_dict())

    # 3. LLM synthesis or fallback
    evidence_summary = json.dumps([{"id": e["id"], "title": e["title"], "details": e["details"]} for e in evidence_nodes])
    user_prompt = f"""Investigate this indicator based on the collected threat intelligence:
INDICATOR PAYLOAD:
{json.dumps(raw_payload, indent=2)}

VERIFIED THREAT EVIDENCE:
{evidence_summary}

Formulate your threat intel hypothesis in JSON."""

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ]

    with timer.stage("llm_ms"):
        llm_resp = await ollama_llm.chat(messages=messages, json_format=True)
    hypothesis = None
    try:
        hypothesis = json.loads(llm_resp.get("content", ""))
    except Exception:
        pass

    if not hypothesis or "verdict" not in hypothesis:
        is_c2 = f_res.data.get("found", False)
        actor = c_res.data.get("associated_threat_actor", "Unknown")
        hypothesis = {
            "verdict": "MALICIOUS" if is_c2 else "SUSPICIOUS",
            "confidence": 0.94 if is_c2 else 0.70,
            "severity": "CRITICAL" if is_c2 else "MEDIUM",
            "reasoning": f"Threat intel verified IP status. Associated actor: {actor}.",
            "cited_evidence_ids": [e["id"] for e in evidence_nodes],
            "mitre_technique": "T1071",
        }

    rep = timer.stop()
    return {
        "evidence_nodes": evidence_nodes,
        "specialist_hypothesis": hypothesis,
        "assigned_specialist": agent_role,
        "critique_rounds": 0,
        "critique_decision": "PENDING",
        "stage_timings": [{"stage": agent_role, "duration_ms": rep["total_ms"], "sub_stages_ms": rep["stages_ms"]}],
    }

