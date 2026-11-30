import pytest
from src.background_methods.n1_graph_check.cmdb_topology import CMDBGraph, HostNode, Subnet
from src.background_methods.n1_graph_check.path_validator import PathValidator, PathValidationResult


def test_cmdb_initialization():
    cmdb = CMDBGraph()
    assert cmdb.graph.number_of_nodes() >= 9
    assert cmdb.graph.number_of_edges() >= 10

    # Test host lookup by IP and hostname
    web = cmdb.get_host("10.0.1.10")
    assert web is not None
    assert web.hostname == "web-prod-01"
    assert web.criticality == 0.6

    by_name = cmdb.get_host("web-prod-01")
    assert by_name is not None
    assert by_name.ip == "10.0.1.10"


def test_path_validator_valid_hops():
    validator = PathValidator()

    # Admin workstation -> Jumpbox (Direct edge)
    res = validator.validate_attack_path(
        source_ip_or_host="10.0.2.102",
        dest_ip_or_host="10.0.4.50",
        protocol="SSH",
        port=22,
    )
    assert res.is_valid is True
    assert res.status == "VERIFIED"
    assert len(res.shortest_path_hops) == 2

    # Admin workstation -> Jumpbox -> Primary Database (Multi-hop allowable)
    res_multi = validator.validate_attack_path(
        source_ip_or_host="10.0.2.102",
        dest_ip_or_host="10.0.3.50",
    )
    assert res_multi.is_valid is True
    assert res_multi.status == "VERIFIED"
    assert len(res_multi.shortest_path_hops) == 3
    assert res_multi.shortest_path_hops == ["10.0.2.102", "10.0.4.50", "10.0.3.50"]


def test_path_validator_impossible_dmz_to_db():
    validator = PathValidator()

    # DMZ Web Server directly to Database Server (Forbidden lateral hop)
    res = validator.validate_attack_path(
        source_ip_or_host="10.0.1.10",
        dest_ip_or_host="10.0.3.50",
    )
    assert res.is_valid is False
    assert res.status == "REJECTED_UNREACHABLE"
    assert res.violation_code == "DIRECT_DMZ_TO_DB_PROHIBITED"
    assert "DMZ" in res.reason and "Database" in res.reason


def test_path_validator_unknown_hosts():
    validator = PathValidator()

    # Unknown source IP
    res1 = validator.validate_attack_path(
        source_ip_or_host="192.168.1.99",
        dest_ip_or_host="10.0.1.10",
    )
    assert res1.is_valid is False
    assert res1.status == "REJECTED_UNKNOWN_HOST"
    assert res1.violation_code == "UNKNOWN_SOURCE_HOST"

    # Unknown destination
    res2 = validator.validate_attack_path(
        source_ip_or_host="10.0.1.10",
        dest_ip_or_host="nonexistent-server.corp",
    )
    assert res2.is_valid is False
    assert res2.status == "REJECTED_UNKNOWN_HOST"
    assert res2.violation_code == "UNKNOWN_DESTINATION_HOST"


def test_path_validator_protocol_mismatch():
    validator = PathValidator()

    # Jumpbox to web server allows SSH (port 22), not RDP (port 3389)
    res = validator.validate_attack_path(
        source_ip_or_host="10.0.4.50",
        dest_ip_or_host="10.0.1.10",
        protocol="RDP",
        port=3389,
    )
    assert res.is_valid is False
    assert res.status == "REJECTED_POLICY_VIOLATION"
    assert res.violation_code == "FIREWALL_PORT_PROTOCOL_MISMATCH"

