"""
Path Validator (N1 Graph Check - SSE).
Validates lateral movement, network reachability, and attack chains deterministically
against the CMDB topology using NetworkX (nx.has_path, nx.shortest_path).
"""

from dataclasses import dataclass, field
import time
from typing import List, Optional, Dict, Any
import networkx as nx
from src.background_methods.n1_graph_check.cmdb_topology import CMDBGraph, HostNode


@dataclass
class PathValidationResult:
    is_valid: bool
    status: str  # "VERIFIED", "REJECTED_UNREACHABLE", "REJECTED_UNKNOWN_HOST", "REJECTED_POLICY_VIOLATION"
    reason: str
    source_ip: str
    destination_ip: str
    source_host: Optional[str] = None
    destination_host: Optional[str] = None
    source_criticality: float = 0.0
    destination_criticality: float = 0.0
    shortest_path_hops: List[str] = field(default_factory=list)
    violation_code: Optional[str] = None
    execution_ms: float = 0.0


class PathValidator:
    """
    Validates lateral movement claims made by LLM agents.
    If an agent asserts an attacker hopped directly from a DMZ Web server
    to a Database Server with no valid topological route or firewall allowance,
    the verdict is rejected with deterministic invariant EGS penalty.
    """

    def __init__(self, cmdb: Optional[CMDBGraph] = None):
        self.cmdb = cmdb or CMDBGraph()

    def validate_attack_path(
        self,
        source_ip_or_host: str,
        dest_ip_or_host: str,
        protocol: Optional[str] = None,
        port: Optional[int] = None,
        user_role: Optional[str] = None,
    ) -> PathValidationResult:
        t0 = time.perf_counter()
        result = self._validate_attack_path_impl(
            source_ip_or_host=source_ip_or_host,
            dest_ip_or_host=dest_ip_or_host,
            protocol=protocol,
            port=port,
            user_role=user_role,
        )
        result.execution_ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return result

    def _validate_attack_path_impl(
        self,
        source_ip_or_host: str,
        dest_ip_or_host: str,
        protocol: Optional[str] = None,
        port: Optional[int] = None,
        user_role: Optional[str] = None,
    ) -> PathValidationResult:
        src = self.cmdb.get_host(source_ip_or_host)
        dst = self.cmdb.get_host(dest_ip_or_host)

        if not src:
            return PathValidationResult(
                is_valid=False,
                status="REJECTED_UNKNOWN_HOST",
                reason=f"Source entity '{source_ip_or_host}' does not exist in corporate CMDB inventory.",
                source_ip=source_ip_or_host,
                destination_ip=dest_ip_or_host,
                violation_code="UNKNOWN_SOURCE_HOST",
            )

        if not dst:
            return PathValidationResult(
                is_valid=False,
                status="REJECTED_UNKNOWN_HOST",
                reason=f"Destination entity '{dest_ip_or_host}' does not exist in corporate CMDB inventory.",
                source_ip=src.ip,
                destination_ip=dest_ip_or_host,
                source_host=src.hostname,
                source_criticality=src.criticality,
                violation_code="UNKNOWN_DESTINATION_HOST",
            )

        # Self-loop / localhost check
        if src.ip == dst.ip:
            return PathValidationResult(
                is_valid=True,
                status="VERIFIED",
                reason="Source and destination are the same host (local execution).",
                source_ip=src.ip,
                destination_ip=dst.ip,
                source_host=src.hostname,
                destination_host=dst.hostname,
                source_criticality=src.criticality,
                destination_criticality=dst.criticality,
                shortest_path_hops=[src.ip],
            )

        # 1. Topological Connectivity Check via NetworkX
        has_path = nx.has_path(self.cmdb.graph, src.ip, dst.ip)
        if not has_path:
            # Check if this is the classic DMZ to Database forbidden hop
            if src.subnet.value == "10.0.1.0/24" and dst.subnet.value == "10.0.3.0/24":
                reason = (
                    f"Direct lateral hop from DMZ host '{src.hostname}' ({src.ip}) to "
                    f"isolated Database host '{dst.hostname}' ({dst.ip}) is architecturally impossible. "
                    f"Subnets are segregated by physical firewall boundary."
                )
                violation_code = "DIRECT_DMZ_TO_DB_PROHIBITED"
            else:
                reason = (
                    f"No allowable network route exists in CMDB topology from "
                    f"'{src.hostname}' ({src.ip}) to '{dst.hostname}' ({dst.ip})."
                )
                violation_code = "NO_TOPOLOGICAL_ROUTE"

            return PathValidationResult(
                is_valid=False,
                status="REJECTED_UNREACHABLE",
                reason=reason,
                source_ip=src.ip,
                destination_ip=dst.ip,
                source_host=src.hostname,
                destination_host=dst.hostname,
                source_criticality=src.criticality,
                destination_criticality=dst.criticality,
                violation_code=violation_code,
            )

        # 2. Extract Shortest Route
        path = nx.shortest_path(self.cmdb.graph, src.ip, dst.ip)

        # 3. Direct Edge Protocol / Port Validation if specified
        if len(path) == 2 and (port or protocol):
            edge_data = self.cmdb.graph.get_edge_data(src.ip, dst.ip)
            if edge_data:
                matching_rules = []
                for _, edge in edge_data.items():
                    port_match = (port is None) or (edge.get("port") == port)
                    proto_match = (protocol is None) or (edge.get("protocol") == protocol.upper())
                    if port_match and proto_match:
                        matching_rules.append(edge)

                if not matching_rules:
                    return PathValidationResult(
                        is_valid=False,
                        status="REJECTED_POLICY_VIOLATION",
                        reason=(
                            f"Firewall ACL on route from '{src.hostname}' to '{dst.hostname}' "
                            f"does not permit traffic for port={port}, protocol={protocol}."
                        ),
                        source_ip=src.ip,
                        destination_ip=dst.ip,
                        source_host=src.hostname,
                        destination_host=dst.hostname,
                        source_criticality=src.criticality,
                        destination_criticality=dst.criticality,
                        shortest_path_hops=path,
                        violation_code="FIREWALL_PORT_PROTOCOL_MISMATCH",
                    )

        # Path exists and passed all rules
        hop_names = [self.cmdb.get_host(h).hostname if self.cmdb.get_host(h) else h for h in path]
        return PathValidationResult(
            is_valid=True,
            status="VERIFIED",
            reason=f"Valid path verified across {len(path)-1} hop(s): {' -> '.join(hop_names)}.",
            source_ip=src.ip,
            destination_ip=dst.ip,
            source_host=src.hostname,
            destination_host=dst.hostname,
            source_criticality=src.criticality,
            destination_criticality=dst.criticality,
            shortest_path_hops=path,
        )
