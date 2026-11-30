from fastapi import APIRouter, Query, status
from src.schemas.api_schemas import LedgerRecordRequest
from src.background_methods.n4_evidence_ledger import evidence_ledger, ledger_verifier
from src.utils.timing import ExecutionTimer

router = APIRouter(tags=["N4-EvidenceLedger"])


@router.post("/ledger/record", status_code=status.HTTP_201_CREATED)
async def append_ledger_record(req: LedgerRecordRequest):
    timer = ExecutionTimer("ledger_record")
    with timer.stage("append_and_sign_ms"):
        entry = evidence_ledger.append_entry(
            incident_id=req.incident_id,
            agent_id=req.agent_id,
            action=req.action,
            evidence_payload=req.evidence_payload,
        )
    out = entry.to_dict()
    out["execution_timings"] = timer.stop()
    return out


@router.get("/ledger/records")
async def get_ledger_records(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    timer = ExecutionTimer("ledger_records")
    with timer.stage("read_entries_ms"):
        entries = evidence_ledger.get_entries(limit=limit, offset=offset)
    return {
        "total_entries": evidence_ledger.get_total_count(),
        "entries": [e.to_dict() for e in entries],
        "execution_timings": timer.stop(),
    }


@router.get("/ledger/verify")
async def verify_ledger_integrity():
    timer = ExecutionTimer("ledger_verify")
    with timer.stage("verify_chain_ms"):
        res = ledger_verifier.verify_chain()
    return {
        "is_valid": res.is_valid,
        "total_entries_verified": res.total_entries_verified,
        "genesis_valid": res.genesis_valid,
        "hash_linkage_valid": res.hash_linkage_valid,
        "signatures_valid": res.signatures_valid,
        "tampered_indices": res.tampered_indices,
        "failure_reason": res.failure_reason,
        "tip_hash": res.tip_hash,
        "execution_timings": timer.stop(),
    }
