"""
CMDB Graph Topology Model (N1 Graph Check - SSE).
Constructs and maintains a NetworkX directed graph modeling:
- Subnets (DMZ, Internal Corporate, Database Tier, Identity/Admin, Cloud)
- Hosts with IP, OS, role, and asset criticality score C_asset in [0, 1]
- Allowed network routes and firewall ACLs
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional, Any
import networkx as nx


class Subnet(str, Enum):
    DMZ = "10.0.1.0/24"
    CORPORATE = "10.0.2.0/24"
    DATABASE = "10.0.3.0/24"
    IDENTITY = "10.0.4.0/24"
    CLOUD = "10.0.5.0/24"


@dataclass
class HostNode:
    ip: str
    hostname: str
    subnet: Subnet
    criticality: float  # C_asset in [0.0, 1.0]
    os: str = "Linux"
    open_ports: List[int] = field(default_factory=list)
    roles: List[str] = field(default_factory=list)


class CMDBGraph:
    """
    Structural Simulation Engine (SSE) Corporate Topology Graph G_CMDB = (V, E).
    Wraps a NetworkX MultiDiGraph representing enterprise infrastructure.
    """

    def __init__(self):
        self.graph = nx.MultiDiGraph()
        self._ip_to_host: Dict[str, HostNode] = {}
        self._hostname_to_ip: Dict[str, str] = {}
        self.initialize_enterprise_topology()

    def add_host(self, host: HostNode):
        self._ip_to_host[host.ip] = host
        self._hostname_to_ip[host.hostname.lower()] = host.ip
        self.graph.add_node(
            host.ip,
            hostname=host.hostname,
            subnet=host.subnet.value,
            criticality=host.criticality,
            os=host.os,
            open_ports=host.open_ports,
            roles=host.roles,
        )

    def add_firewall_rule(
        self,
        src_ip: str,
        dst_ip: str,
        port: int,
        protocol: str,
        action: str = "ALLOW",
        bidirectional: bool = False,
    ):
        """Add an allowed traffic route / firewall rule edge in G_CMDB."""
        self.graph.add_edge(
            src_ip,
            dst_ip,
            port=port,
            protocol=protocol.upper(),
            action=action.upper(),
        )
        if bidirectional:
            self.graph.add_edge(
                dst_ip,
                src_ip,
                port=port,
                protocol=protocol.upper(),
                action=action.upper(),
            )

    def get_host(self, ip_or_hostname: str) -> Optional[HostNode]:
        if ip_or_hostname in self._ip_to_host:
            return self._ip_to_host[ip_or_hostname]
        lowered = ip_or_hostname.lower()
        if lowered in self._hostname_to_ip:
            return self._ip_to_host[self._hostname_to_ip[lowered]]
        return None

    def initialize_enterprise_topology(self):
        """
        Populate synthetic enterprise network topology:
        - DMZ: Web proxy & Public API server
        - Corporate: Workstations & File server
        - Database Tier: Isolated primary DB & replica
        - Identity Tier: Domain Controller & Jumpbox / Bastion
        """
        # DMZ Hosts (Criticality: 0.5 - 0.6)
        dmz_web = HostNode(
            ip="10.0.1.10",
            hostname="web-prod-01",
            subnet=Subnet.DMZ,
            criticality=0.6,
            os="Ubuntu 22.04",
            open_ports=[80, 443],
            roles=["web_server", "nginx"],
        )
        dmz_proxy = HostNode(
            ip="10.0.1.15",
            hostname="proxy-ext-01",
            subnet=Subnet.DMZ,
            criticality=0.5,
            os="Alpine 3.19",
            open_ports=[443, 8080],
            roles=["reverse_proxy"],
        )

        # Corporate Workstations (Criticality: 0.2 - 0.4)
        corp_ws1 = HostNode(
            ip="10.0.2.101",
            hostname="ws-fin-alice",
            subnet=Subnet.CORPORATE,
            criticality=0.3,
            os="Windows 11",
            open_ports=[445, 3389],
            roles=["workstation", "finance"],
        )
        corp_ws2 = HostNode(
            ip="10.0.2.102",
            hostname="ws-eng-bob",
            subnet=Subnet.CORPORATE,
            criticality=0.3,
            os="Ubuntu 22.04",
            open_ports=[22],
            roles=["workstation", "engineering"],
        )
        corp_file = HostNode(
            ip="10.0.2.50",
            hostname="filesrv-corp",
            subnet=Subnet.CORPORATE,
            criticality=0.5,
            os="Windows Server 2022",
            open_ports=[445, 139],
            roles=["file_server", "smb"],
        )

        # Identity & Bastion Tier (Criticality: 0.8 - 1.0)
        dc_primary = HostNode(
            ip="10.0.4.10",
            hostname="dc01-corp-domain",
            subnet=Subnet.IDENTITY,
            criticality=1.0,
            os="Windows Server 2022",
            open_ports=[53, 88, 389, 445, 636],
            roles=["domain_controller", "kdc", "dns"],
        )
        jumpbox = HostNode(
            ip="10.0.4.50",
            hostname="bastion-admin-01",
            subnet=Subnet.IDENTITY,
            criticality=0.85,
            os="Debian 12",
            open_ports=[22, 443],
            roles=["jumpbox", "bastion"],
        )

        # Database Tier (Isolated - Criticality: 0.9 - 0.95)
        db_primary = HostNode(
            ip="10.0.3.50",
            hostname="db-core-prod",
            subnet=Subnet.DATABASE,
            criticality=0.95,
            os="RHEL 9",
            open_ports=[5432, 22],
            roles=["postgresql", "primary_database"],
        )
        db_analytics = HostNode(
            ip="10.0.3.51",
            hostname="db-analytics-ro",
            subnet=Subnet.DATABASE,
            criticality=0.75,
            os="RHEL 9",
            open_ports=[5432, 22],
            roles=["postgresql", "read_replica"],
        )

        for h in [dmz_web, dmz_proxy, corp_ws1, corp_ws2, corp_file, dc_primary, jumpbox, db_primary, db_analytics]:
            self.add_host(h)

        # Firewall routing topology (Enforcing least privilege and DMZ isolation)
        # DMZ Web -> Jumpbox (SSH 22 allowed for administration)
        self.add_firewall_rule("10.0.4.50", "10.0.1.10", port=22, protocol="SSH")
        # Jumpbox -> Database Tier (Postgres 5432 & SSH 22 allowed)
        self.add_firewall_rule("10.0.4.50", "10.0.3.50", port=5432, protocol="TCP")
        self.add_firewall_rule("10.0.4.50", "10.0.3.50", port=22, protocol="SSH")
        self.add_firewall_rule("10.0.4.50", "10.0.3.51", port=5432, protocol="TCP")

        # Corporate Workstations -> Domain Controller (Kerberos 88, LDAP 389, DNS 53)
        for ws in ["10.0.2.101", "10.0.2.102"]:
            self.add_firewall_rule(ws, "10.0.4.10", port=88, protocol="KERBEROS")
            self.add_firewall_rule(ws, "10.0.4.10", port=389, protocol="LDAP")
            self.add_firewall_rule(ws, "10.0.4.10", port=53, protocol="DNS")
            # Workstations -> File Server (SMB 445)
            self.add_firewall_rule(ws, "10.0.2.50", port=445, protocol="SMB")

        # Admin Workstation (Bob) -> Jumpbox (SSH 22)
        self.add_firewall_rule("10.0.2.102", "10.0.4.50", port=22, protocol="SSH")

        # DMZ Web -> Internal App proxy (Port 8080)
        self.add_firewall_rule("10.0.1.10", "10.0.1.15", port=8080, protocol="TCP", bidirectional=True)
        # Corporate Workstations -> Proxy (Port 443 outbound web)
        for ws in ["10.0.2.101", "10.0.2.102"]:
            self.add_firewall_rule(ws, "10.0.1.15", port=443, protocol="HTTPS")

        # NOTE: Direct edge from 10.0.1.10 (DMZ) -> 10.0.3.50 (Database) DOES NOT EXIST (Segregated by design)
