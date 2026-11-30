"""
Phishing Specialist Agent Node.
Analyzes email headers, SPF/DKIM authentication, embedded URLs, and deceptive domains.
Calls phishing tools via OPA-guarded execution.
"""

import json
import logging
from typing import Any, Dict, List
from src.agents.state import AgentState
from src.agents.llm import ollama_llm
from src.tools import get_ollama_tools_for_role, get_tools_for_role, execute_secure_tool
from src.utils.timing import ExecutionTimer

logger = logging.getLogger("secureagent.agents.phishing")

SYSTEM_PROMPT = """You are the Phishing Specialist Agent in an automated SOC triage pipeline.
Your duty is to investigate suspicious emails, analyze authentication headers (SPF, DKIM, DMARC),
inspect embedded URLs, evaluate domain entropy, and formulate a grounded security verdict.

You MUST use your available tools:
- extract_email_artifacts: To parse headers, URLs, and authentication status.
- check_domain_reputation: To test domain entropy, typosquatting, and suspicious TLDs.
- whois_lookup: To inspect domain age.
- query_threat_intel: To check reputation.

Output your final verdict in strict JSON format:
{
  "verdict": "MALICIOUS" | "SUSPICIOUS" | "BENIGN",
  "confidence": <float 0.0 to 1.0>,
  "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "reasoning": "<clear justification citing evidence>",
  "cited_evidence_ids": ["<list of EvidenceNode IDs used>"],
  "mitre_technique": "T1566"
}
"""


async def phishing_specialist_node(state: AgentState) -> Dict[str, Any]:
    """Execute phishing investigation with tool calls."""
    timer = ExecutionTimer("specialist:phishing_agent", register=False)
    agent_role = "phishing_agent"
    incident_id = state["incident_id"]
    taint_score = state.get("taint_score", 0.0)
    raw_payload = state.get("raw_payload", {})

    available_tools = get_tools_for_role(agent_role)
    ollama_tools = get_ollama_tools_for_role(agent_role)
    evidence_nodes: List[Dict[str, Any]] = []

    with timer.stage("tools_ms"):
        # 1. Primary artifact extraction tool
        extract_def = available_tools["extract_email_artifacts"]
        ext_res = await execute_secure_tool(
            agent_role=agent_role,
            tool_name="extract_email_artifacts",
            tool_func=extract_def.func,
            params={"raw_payload": raw_payload},
            taint_score=taint_score,
            incident_id=incident_id,
        )
        if ext_res.success and ext_res.evidence_node:
            evidence_nodes.append(ext_res.evidence_node.to_dict())

        # 2. Check domains if URLs found
        urls = ext_res.data.get("urls_found", []) if ext_res.success else []
        for url in urls[:3]:  # Limit to first 3 URLs
            dom_def = available_tools["check_domain_reputation"]
            dom_res = await execute_secure_tool(
                agent_role=agent_role,
                tool_name="check_domain_reputation",
                tool_func=dom_def.func,
                params={"domain": url},
                taint_score=taint_score,
                incident_id=incident_id,
            )
            if dom_res.success and dom_res.evidence_node:
                evidence_nodes.append(dom_res.evidence_node.to_dict())

    # 3. Prompt Ollama to synthesize hypothesis from gathered evidence
    evidence_summary = json.dumps([{"id": e["id"], "title": e["title"], "details": e["details"]} for e in evidence_nodes])
    user_prompt = f"""Investigate this email event based on the extracted evidence:
RAW PAYLOAD:
{json.dumps(raw_payload, indent=2)}

VERIFIED EVIDENCE COLLECTED:
{evidence_summary}

Formulate your specialist triage hypothesis in JSON."""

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

    # Deterministic fallback if LLM offline / invalid json
    if not hypothesis or "verdict" not in hypothesis:
        is_mal = (
            ext_res.data.get("is_authentication_failed", False)
            or len(ext_res.data.get("urgent_triggers", [])) > 0
            or any(e["details"].get("verdict") == "SUSPICIOUS" for e in evidence_nodes if "details" in e)
        )
        hypothesis = {
            "verdict": "MALICIOUS" if is_mal else "BENIGN",
            "confidence": 0.92 if is_mal else 0.85,
            "severity": "HIGH" if is_mal else "LOW",
            "reasoning": f"Email analysis verified authentication flags and domain reputation. {len(urls)} URLs analyzed.",
            "cited_evidence_ids": [e["id"] for e in evidence_nodes],
            "mitre_technique": "T1566",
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

