import time
import uuid
import pytest
from httpx import AsyncClient

from src.agents.graph import router_node
from src.agents.quality_checker import quality_checker_node
from src.utils.timing import ExecutionTimer, TimingRegistry


def test_execution_timer_tracks_stages_and_total():
    reg = TimingRegistry(max_recent=10)
    timer = ExecutionTimer("unit_test_op", log=False, register=False)

    with timer.stage("step_one_ms"):
        time.sleep(0.01)
    with timer.stage("step_two_ms"):
        time.sleep(0.005)

    rep = timer.stop()
    reg.record(rep["operation"], rep)

    assert rep["operation"] == "unit_test_op"
    assert "step_one_ms" in rep["stages_ms"]
    assert "step_two_ms" in rep["stages_ms"]
    assert rep["stages_ms"]["step_one_ms"] >= 5.0
    assert rep["total_ms"] >= rep["stages_ms"]["step_one_ms"] + rep["stages_ms"]["step_two_ms"] - 1.0
    assert rep["total_seconds"] == pytest.approx(rep["total_ms"] / 1000.0, abs=0.001)

    summary = reg.get_summary()
    assert summary["unit_test_op"]["count"] == 1
    assert len(reg.get_recent(limit=5, operation="unit_test_op")) == 1


@pytest.mark.asyncio
async def test_agent_nodes_record_stage_timings():
    state = {
        "incident_id": "INC-TIMING-01",
        "alert_id": "ALT-TIMING-01",
        "source": "email",
        "raw_payload": {"email_text": "Verify account"},
        "taint_score": 0.70,
        "assigned_specialist": "",
        "extracted_iocs": {},
        "evidence_nodes": [{"id": "EV-1", "is_verified": True}],
        "specialist_hypothesis": {
            "verdict": "SUSPICIOUS",
            "confidence": 0.85,
            "cited_evidence_ids": ["EV-1"],
            "reasoning": "Suspicious link.",
        },
        "critique_history": [],
        "critique_rounds": 1,
        "critique_decision": "AGREE",
        "stage_timings": [],
    }
    r_out = router_node(state)
    assert len(r_out["stage_timings"]) == 1
    assert r_out["stage_timings"][0]["stage"] == "router"
    assert r_out["stage_timings"][0]["duration_ms"] >= 0.0

    state["assigned_specialist"] = r_out["assigned_specialist"]
    state["stage_timings"] = r_out["stage_timings"]
    qc_out = await quality_checker_node(state)

    assert "execution_timings" in qc_out
    assert qc_out["execution_timings"]["total_ms"] >= 0.0
    assert "router" in qc_out["execution_timings"]["stages_ms"]
    assert "quality_checker" in qc_out["execution_timings"]["stages_ms"]


@pytest.mark.asyncio
async def test_api_endpoints_expose_execution_timings_and_headers(client: AsyncClient):
    # 1. Root endpoint has X-Execution-Time-Ms header and execution_ms
    resp_root = await client.get("/")
    assert resp_root.status_code == 200
    assert "x-execution-time-ms" in resp_root.headers
    assert float(resp_root.headers["x-execution-time-ms"]) >= 0.0
    assert "execution_ms" in resp_root.json()

    # 2. Health endpoint has total_ms
    resp_health = await client.get("/api/v1/health")
    assert resp_health.status_code == 200
    assert resp_health.json()["total_ms"] >= 0.0

    # 3. Ingestion endpoint returns stage-by-stage execution_timings
    resp_ing = await client.post(
        "/api/v1/ingest",
        json={
            "source": "wazuh",
            "raw_payload": {"raw_log": f"sshd auth event {uuid.uuid4().hex[:8]}"},
            "severity": "low",
        },
    )
    assert resp_ing.status_code == 201
    ing_timings = resp_ing.json()["execution_timings"]
    assert ing_timings["total_ms"] >= 0.0
    for expected_stage in ("fingerprint_ms", "redis_dedup_ms", "sc1_sanitizer_ms", "db_persist_ms", "redis_queue_ms"):
        assert expected_stage in ing_timings["stages_ms"]

    alert_id = resp_ing.json()["id"]

    # 4. Triage endpoint returns stage breakdown + total_ms
    resp_triage = await client.post(f"/api/v1/alerts/{alert_id}/triage")
    assert resp_triage.status_code == 200
    tri_timings = resp_triage.json()["execution_timings"]
    assert tri_timings["total_ms"] >= 0.0
    for expected_stage in (
        "db_lookup_ms",
        "agent_swarm_ms",
        "indicator_extraction_ms",
        "hypothesis_synthesis_ms",
        "aei_governance_ms",
        "xai_dag_build_ms",
        "sc3_memory_guard_ms",
        "ws_broadcast_ms",
    ):
        assert expected_stage in tri_timings["stages_ms"]

    # 5. SSE path validation, rules, ledger, and system/timings
    resp_sse = await client.post(
        "/api/v1/sse/validate-path",
        json={"source": "10.0.1.10", "destination": "10.0.3.50"},
    )
    assert resp_sse.status_code == 200
    assert resp_sse.json()["execution_ms"] >= 0.0

    resp_rules = await client.post(
        "/api/v1/rules/generate",
        json={"incident_id": "INC-TIM-1", "iocs": {"destination_ip": "198.51.100.7"}, "rule_type": "sigma"},
    )
    assert resp_rules.status_code == 200
    rule_timings = resp_rules.json()["execution_timings"]
    assert rule_timings["total_ms"] >= 0.0
    assert "sigma_ms" in rule_timings["stages_ms"]

    resp_sys = await client.get("/api/v1/system/timings?limit=20")
    assert resp_sys.status_code == 200
    sys_data = resp_sys.json()
    assert "summary_by_operation" in sys_data
    assert "ingestion_pipeline" in sys_data["summary_by_operation"]
    assert "triage_alert" in sys_data["summary_by_operation"]
    assert len(sys_data["recent_executions"]) >= 1


@pytest.mark.asyncio
async def test_fast_triage_cache_and_background_swarm_dispatch(client: AsyncClient):
    resp_ing = await client.post(
        "/api/v1/ingest",
        json={
            "source": "lanl",
            "raw_payload": {
                "src_comp": "10.0.1.10",
                "dst_comp": "10.0.3.50",
                "raw_log": f"lateral probe {uuid.uuid4().hex[:8]}",
            },
            "severity": "high",
        },
    )
    assert resp_ing.status_code == 201
    alert_id = resp_ing.json()["id"]

    # 1. Initial triage returns fast (< 2000ms) and schedules background swarm
    resp_first = await client.post(f"/api/v1/alerts/{alert_id}/triage")
    assert resp_first.status_code == 200
    d1 = resp_first.json()
    assert d1["cache_hit"] is False
    assert d1["swarm_status"] == "RUNNING"
    assert d1["execution_timings"]["total_ms"] < 2000.0

    # 2. Repeat triage returns instant cache hit
    resp_cached = await client.post(f"/api/v1/alerts/{alert_id}/triage")
    assert resp_cached.status_code == 200
    d2 = resp_cached.json()
    assert d2["cache_hit"] is True
    assert "cache_lookup_ms" in d2["execution_timings"]["stages_ms"]
    assert d2["execution_timings"]["total_ms"] < 2000.0

    # 3. GET /alerts/{alert_id}/triage returns cached entry
    resp_get = await client.get(f"/api/v1/alerts/{alert_id}/triage")
    assert resp_get.status_code == 200
    assert resp_get.json()["cache_hit"] is True

    # 4. refresh=true bypasses cache
    resp_refresh = await client.post(f"/api/v1/alerts/{alert_id}/triage?refresh=true")
    assert resp_refresh.status_code == 200
    assert resp_refresh.json()["cache_hit"] is False

    from src.api.v1.routes.alerts import cancel_background_swarm_tasks
    await cancel_background_swarm_tasks()
