"""
LangGraph Swarm State Definition.
Maintains the full execution context across specialists, tools, debate rounds, and the quality checker.
"""

from typing import Annotated, Any, Dict, List, Optional, TypedDict
import operator


class AgentState(TypedDict):
    """Global immutable state propagated through the LangGraph StateGraph."""
    incident_id: str
    alert_id: str
    source: str
    raw_payload: Dict[str, Any]
    taint_score: float
    assigned_specialist: str  # phishing_agent | triage_agent | malware_agent | threat_intel_agent

    # Extracted Indicators of Compromise (IoCs)
    extracted_iocs: Dict[str, List[str]]  # ips, domains, hashes, urls, users

    # Tool invocation & Evidence DAG nodes
    evidence_nodes: Annotated[List[Dict[str, Any]], operator.add]

    # Specialist Initial Assessment
    specialist_hypothesis: Optional[Dict[str, Any]]
    # e.g.: {"verdict": "MALICIOUS", "confidence": 0.92, "reasoning": "...", "cited_evidence_ids": ["EV-..."]}

    # Method N2: System-2 Critique & Debate History
    critique_history: Annotated[List[Dict[str, Any]], operator.add]
    critique_rounds: int
    critique_decision: str  # "PENDING" | "AGREE" | "OBJECTION" | "CONTESTED_ESCALATED"

    # Quality Checker Final Assessment
    evidence_grounding_score: float  # EGS in [0.0, 1.0]
    final_verdict: Optional[str]  # "BENIGN" | "SUSPICIOUS" | "MALICIOUS" | "FALSE_POSITIVE"
    confidence: float
    entropy_score: float
    autonomy_level: int  # 0 to 4
    is_grounded: bool
    requires_human_approval: bool

    # Runtime profiling per LangGraph node (accumulated via operator.add)
    stage_timings: Annotated[List[Dict[str, Any]], operator.add]
    execution_timings: Optional[Dict[str, Any]]

