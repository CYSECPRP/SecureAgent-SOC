"""Exercise the proposed SOC flow and emit debug logs. No external services required."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.schemas.api_schemas import AlertCreate
from src.schemas.enums import AlertSeverity, TelemetrySource
from src.pipelines.ingestion_pipeline import IngestionPipeline
from src.api.v1.routes.alerts import triage_alert
from src.api.v1.routes.governance import AnalystFeedbackRequest, get_xai_dag, submit_feedback
from src.agents.graph import soc_swarm_app
from src.utils.timing import ExecutionTimer


class FakeRedis:
    def __init__(self):
        self.store = {}
        self.lists = {}

    async def get(self, key):
        return self.store.get(key)

    async def incr(self, key):
        self.store[key] = int(self.store.get(key) or 0) + 1
        return self.store[key]

    async def set(self, key, value, ex=None):
        self.store[key] = value

    async def rpush(self, key, value):
        self.lists.setdefault(key, []).append(value)


class FakeDB:
    def __init__(self):
        self.rows = {}

    def add(self, obj):
        self.rows[obj.id] = obj

    async def commit(self):
        return None

    async def refresh(self, obj):
        return None

    async def execute(self, _query):
        db = self

        class Result:
            def scalar_one_or_none(self_inner):
                return next(iter(db.rows.values()), None)

        return Result()


async def main():
    total_timer = ExecutionTimer("probe_workflow_end_to_end")
    db = FakeDB()
    redis = FakeRedis()
    alert_in = AlertCreate(
        source=TelemetrySource.LANL,
        raw_payload={
            "src_comp": "10.0.1.10",
            "dst_comp": "10.0.3.50",
            "auth_type": "Kerberos",
            "is_redteam": True,
        },
        severity=AlertSeverity.HIGH,
        source_ip="10.0.1.10",
        destination_ip="10.0.3.50",
    )
    with total_timer.stage("ingestion_ms"):
        ingested = await IngestionPipeline.process(alert_in, db, redis)
    print("INGEST_TIMINGS", ingested.execution_timings)

    with total_timer.stage("triage_api_ms"):
        triage = await triage_alert(ingested.id, db)
    print("TRIAGE_SPECIALIST", triage["assigned_specialist"])
    print("TRIAGE_TIER", triage["autonomy_evaluation"]["tier"])
    print("TRIAGE_TIMINGS", triage["execution_timings"])

    with total_timer.stage("swarm_direct_ms"):
        swarm = await soc_swarm_app.ainvoke({
            "incident_id": "INC-PROBE-HOP",
            "alert_id": ingested.id,
            "source": "lanl",
            "raw_payload": alert_in.raw_payload,
            "taint_score": ingested.taint_score,
            "assigned_specialist": "",
            "extracted_iocs": {},
            "evidence_nodes": [],
            "specialist_hypothesis": None,
            "critique_history": [],
            "critique_rounds": 0,
            "critique_decision": "PENDING",
            "evidence_grounding_score": 0.0,
            "final_verdict": None,
            "confidence": 0.0,
            "entropy_score": 0.0,
            "autonomy_level": 0,
            "is_grounded": False,
            "requires_human_approval": False,
        })
    print("SWARM_SPECIALIST", swarm.get("assigned_specialist"))
    print("SWARM_VERDICT", swarm.get("final_verdict"))
    print("SWARM_AUTONOMY", swarm.get("autonomy_level"))
    print("SWARM_TIMINGS", swarm.get("execution_timings"))

    with total_timer.stage("xai_dag_ms"):
        dag = await get_xai_dag("INC-PROBE-HOP")
    print("DAG_LABEL", dag["nodes"][0]["data"]["label"])
    with total_timer.stage("feedback_ms"):
        feedback = await submit_feedback(AnalystFeedbackRequest(
            incident_id="INC-PROBE-HOP",
            verdict="CONFIRM",
            agent_role="triage_agent",
        ))
    print("FEEDBACK", feedback["status"])
    print("TOTAL_WORKFLOW_TIMINGS", total_timer.stop())


if __name__ == "__main__":
    asyncio.run(main())
