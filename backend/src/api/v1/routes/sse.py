from fastapi import APIRouter
from src.schemas.api_schemas import PathValidationRequest, PathValidationResponse
from src.background_methods.n1_graph_check import CMDBGraph, PathValidator
from src.utils.timing import ExecutionTimer

router = APIRouter(tags=["N1-SSE-GraphCheck"])

_cmdb_graph = CMDBGraph()
_path_validator = PathValidator(cmdb=_cmdb_graph)


@router.post("/sse/validate-path", response_model=PathValidationResponse)
async def validate_attack_path(req: PathValidationRequest) -> PathValidationResponse:
    timer = ExecutionTimer("sse_validate_path")
    with timer.stage("n1_path_validation_ms"):
        res = _path_validator.validate_attack_path(
            source_ip_or_host=req.source,
            dest_ip_or_host=req.destination,
            protocol=req.protocol,
            port=req.port,
            user_role=req.user_role,
        )
    rep = timer.stop()
    return PathValidationResponse(
        is_valid=res.is_valid,
        status=res.status,
        reason=res.reason,
        source_ip=res.source_ip,
        destination_ip=res.destination_ip,
        source_host=res.source_host,
        destination_host=res.destination_host,
        source_criticality=res.source_criticality,
        destination_criticality=res.destination_criticality,
        shortest_path_hops=res.shortest_path_hops,
        violation_code=res.violation_code,
        execution_ms=rep["total_ms"],
    )


@router.get("/sse/topology")
async def get_cmdb_topology():
    timer = ExecutionTimer("sse_topology")
    with timer.stage("serialize_topology_ms"):
        hosts = [
            {
                "ip": h.ip,
                "hostname": h.hostname,
                "subnet": h.subnet.value,
                "criticality": h.criticality,
                "os": h.os,
                "open_ports": h.open_ports,
                "roles": h.roles,
            }
            for h in _cmdb_graph._ip_to_host.values()
        ]
    return {
        "total_hosts": len(hosts),
        "total_edges": _cmdb_graph.graph.number_of_edges(),
        "hosts": hosts,
        "execution_timings": timer.stop(),
    }
