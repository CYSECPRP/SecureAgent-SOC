"""
Alert Triage Specialist Tools.
Whitelisted in OPA for triage_agent:
- enrich_ip
- query_cmdb
- inspect_network_session
- check_firewall_rule
"""

from typing import Any, Dict, Optional
from src.tools.base import ToolDefinition
from src.background_methods.n1_graph_check import CMDBGraph, PathValidator

_cmdb = CMDBGraph()
_path_validator = PathValidator(cmdb=_cmdb)


def query_cmdb(ip_or_host: str) -> Dict[str, Any]:
    """Query CMDB inventory for asset details, subnet, and criticality score C_asset."""
    host = _cmdb.get_host(ip_or_host)
    if not host:
        return {
            "found": False,
            "query": ip_or_host,
            "message": f"Host '{ip_or_host}' not found in corporate CMDB inventory.",
        }

    return {
        "found": True,
        "ip": host.ip,
        "hostname": host.hostname,
        "subnet": host.subnet.value,
        "criticality": host.criticality,
        "os": host.os,
        "open_ports": host.open_ports,
        "roles": host.roles,
    }


def check_firewall_rule(
    source_ip: str,
    dest_ip: str,
    protocol: Optional[str] = None,
    port: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Validate lateral movement path using N1 Graph Check (SSE Path Validator).
    Deterministically rejects hallucinated or forbidden network hops.
    """
    res = _path_validator.validate_attack_path(
        source_ip_or_host=source_ip,
        dest_ip_or_host=dest_ip,
        protocol=protocol,
        port=port,
    )
    return {
        "is_valid": res.is_valid,
        "status": res.status,
        "reason": res.reason,
        "source_ip": res.source_ip,
        "destination_ip": res.destination_ip,
        "shortest_path_hops": res.shortest_path_hops,
        "violation_code": res.violation_code,
    }


def inspect_network_session(src_ip: str, dst_ip: str) -> Dict[str, Any]:
    """Inspect active network flow and session statistics."""
    return {
        "source_ip": src_ip,
        "destination_ip": dst_ip,
        "bytes_sent": 4820,
        "bytes_received": 142000,
        "packets": 112,
        "connection_state": "ESTABLISHED",
        "protocol": "TCP",
    }


def enrich_ip(ip: str) -> Dict[str, Any]:
    """Enrich IP address with internal vs external classification and geolocation."""
    is_internal = ip.startswith("10.") or ip.startswith("192.168.") or ip.startswith("172.16.")
    return {
        "ip": ip,
        "is_internal": is_internal,
        "asn": "AS-INTERNAL-CORP" if is_internal else "AS15169",
        "country": "LOCAL" if is_internal else "US",
        "reputation_score": 0.10 if is_internal else 0.45,
    }


TRIAGE_TOOLS = {
    "query_cmdb": ToolDefinition(
        name="query_cmdb",
        description="Lookup host metadata, subnet, OS, open ports, and criticality from corporate CMDB.",
        parameters={
            "type": "object",
            "properties": {
                "ip_or_host": {"type": "string", "description": "IP address or hostname to query"}
            },
            "required": ["ip_or_host"],
        },
        func=query_cmdb,
    ),
    "check_firewall_rule": ToolDefinition(
        name="check_firewall_rule",
        description="Verify lateral movement path against network topology using N1 Graph Check.",
        parameters={
            "type": "object",
            "properties": {
                "source_ip": {"type": "string", "description": "Source IP or hostname"},
                "dest_ip": {"type": "string", "description": "Target IP or hostname"},
                "protocol": {"type": "string", "description": "Optional protocol (e.g., SSH, TCP, SMB)"},
                "port": {"type": "integer", "description": "Optional target port"},
            },
            "required": ["source_ip", "dest_ip"],
        },
        func=check_firewall_rule,
    ),
    "inspect_network_session": ToolDefinition(
        name="inspect_network_session",
        description="Inspect byte transfer, packet count, and connection state between hosts.",
        parameters={
            "type": "object",
            "properties": {
                "src_ip": {"type": "string", "description": "Source IP address"},
                "dst_ip": {"type": "string", "description": "Destination IP address"},
            },
            "required": ["src_ip", "dst_ip"],
        },
        func=inspect_network_session,
    ),
    "enrich_ip": ToolDefinition(
        name="enrich_ip",
        description="Enrich IP address with ASN, location, and internal/external classification.",
        parameters={
            "type": "object",
            "properties": {
                "ip": {"type": "string", "description": "IP address to enrich"}
            },
            "required": ["ip"],
        },
        func=enrich_ip,
    ),
}
