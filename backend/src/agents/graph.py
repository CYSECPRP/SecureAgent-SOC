"""
LangGraph Multi-Agent Swarm Graph.
Connects Router -> Specialist -> N2 Critique Loop (max 2 rounds) -> Quality Checker.
"""

import logging
import time
from typing import Any, Dict, Literal
from langgraph.graph import StateGraph, END
from src.config import settings
from src.agents.state import AgentState
from src.agents.specialists.phishing import phishing_specialist_node
from src.agents.specialists.triage import triage_specialist_node
from src.agents.specialists.malware import malware_specialist_node
from src.agents.specialists.threat_intel import threat_intel_specialist_node
from src.agents.critique_agent import critique_node, specialist_rebuttal_node
from src.agents.quality_checker import quality_checker_node

logger = logging.getLogger("secureagent.agents.graph")


def router_node(state: AgentState) -> Dict[str, Any]:
    """Inspects telemetry source and indicator presence to assign specialist."""
    t0 = time.perf_counter()
    source = state.get("source", "").lower()
    raw = state.get("raw_payload", {})

    if source == "email" or "email_text" in raw or "email" in str(raw).lower():
        assigned = "phishing_agent"
    elif "sha256" in raw or "hash" in raw or "malware" in str(raw).lower() or "binary" in str(raw).lower():
        assigned = "malware_agent"
    elif "signature" in raw or "suricata" in source or "c2" in str(raw).lower() or "threat_intel" in source:
        assigned = "threat_intel_agent"
    else:
        assigned = "triage_agent"

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 3)

    # #region agent log
    from src._agent_debug import agent_dbg
    agent_dbg(
        "graph.py:router_node",
        "manager assigned specialist",
        {"source": source, "assigned": assigned, "duration_ms": elapsed_ms},
        "H1",
    )
    # #endregion
    return {
        "assigned_specialist": assigned,
        "stage_timings": [{"stage": "router", "agent": assigned, "duration_ms": elapsed_ms}],
    }


def route_specialist_decision(state: AgentState) -> Literal["phishing_node", "triage_node", "malware_node", "threat_intel_node"]:
    assigned = state.get("assigned_specialist", "triage_agent")
    if assigned == "phishing_agent":
        return "phishing_node"
    elif assigned == "malware_agent":
        return "malware_node"
    elif assigned == "threat_intel_agent":
        return "threat_intel_node"
    return "triage_node"


def route_critique_decision(state: AgentState) -> Literal["rebuttal_node", "quality_checker_node"]:
    decision = state.get("critique_decision", "AGREE")
    rounds = state.get("critique_rounds", 0)

    # If objection and haven't exceeded configured max critique rounds, loop to rebuttal
    if decision == "OBJECTION" and rounds < settings.MAX_CRITIQUE_ROUNDS:
        return "rebuttal_node"
    return "quality_checker_node"


def build_soc_swarm_graph() -> StateGraph:
    """Build and compile the LangGraph Multi-Agent SOC Swarm."""
    workflow = StateGraph(AgentState)

    # Add Nodes
    workflow.add_node("router", router_node)
    workflow.add_node("phishing_node", phishing_specialist_node)
    workflow.add_node("triage_node", triage_specialist_node)
    workflow.add_node("malware_node", malware_specialist_node)
    workflow.add_node("threat_intel_node", threat_intel_specialist_node)
    workflow.add_node("critique_node", critique_node)
    workflow.add_node("rebuttal_node", specialist_rebuttal_node)
    workflow.add_node("quality_checker_node", quality_checker_node)

    # Set Entry Point
    workflow.set_entry_point("router")

    # Router -> Specialists
    workflow.add_conditional_edges(
        "router",
        route_specialist_decision,
        {
            "phishing_node": "phishing_node",
            "triage_node": "triage_node",
            "malware_node": "malware_node",
            "threat_intel_node": "threat_intel_node",
        },
    )

    # Specialists -> Critique
    for node in ["phishing_node", "triage_node", "malware_node", "threat_intel_node"]:
        workflow.add_edge(node, "critique_node")

    # Critique -> Rebuttal or Quality Checker
    workflow.add_conditional_edges(
        "critique_node",
        route_critique_decision,
        {
            "rebuttal_node": "rebuttal_node",
            "quality_checker_node": "quality_checker_node",
        },
    )

    # Rebuttal -> Critique (2-round debate loop)
    workflow.add_edge("rebuttal_node", "critique_node")

    # Quality Checker -> END
    workflow.add_edge("quality_checker_node", END)

    return workflow.compile()


# Compiled swarm application singleton
soc_swarm_app = build_soc_swarm_graph()

