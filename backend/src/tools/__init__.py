"""
Central Tools Registry for SecureAgent-SOC.
Provides role-based tool mappings and Ollama function calling specifications.
"""

from typing import Dict, List, Optional
from src.tools.base import ToolDefinition, EvidenceNode, ToolResult, execute_secure_tool
from src.tools.phishing_tools import PHISHING_TOOLS
from src.tools.triage_tools import TRIAGE_TOOLS
from src.tools.malware_tools import MALWARE_TOOLS
from src.tools.intel_tools import INTEL_TOOLS

# Combined global dictionary: name -> ToolDefinition
ALL_TOOLS: Dict[str, ToolDefinition] = {
    **PHISHING_TOOLS,
    **TRIAGE_TOOLS,
    **MALWARE_TOOLS,
    **INTEL_TOOLS,
}

# Role to ToolDefinition mapping
ROLE_TOOLS: Dict[str, Dict[str, ToolDefinition]] = {
    "phishing_agent": PHISHING_TOOLS,
    "triage_agent": TRIAGE_TOOLS,
    "malware_agent": MALWARE_TOOLS,
    "threat_intel_agent": INTEL_TOOLS,
}


def get_tools_for_role(agent_role: str) -> Dict[str, ToolDefinition]:
    """Retrieve whitelisted tool definitions for a specialist agent role."""
    return ROLE_TOOLS.get(agent_role, {})


def get_ollama_tools_for_role(agent_role: str) -> List[Dict]:
    """Retrieve Ollama-compatible function calling schemas for a specialist agent role."""
    tools = get_tools_for_role(agent_role)
    return [t.to_ollama_tool() for t in tools.values()]


__all__ = [
    "ALL_TOOLS",
    "ROLE_TOOLS",
    "EvidenceNode",
    "ToolResult",
    "ToolDefinition",
    "execute_secure_tool",
    "get_tools_for_role",
    "get_ollama_tools_for_role",
]

