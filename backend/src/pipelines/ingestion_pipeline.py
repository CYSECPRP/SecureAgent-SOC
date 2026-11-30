"""Standalone Layer 1 Ingestion Pipeline."""

import hashlib
import json
import uuid
from typing import Any, Dict, Optional
import redis.asyncio as aioredis
from sqlalchemy.ext.asyncio import AsyncSession

from src.config import settings
from src.schemas.orm_tables import AlertModel
from src.schemas.enums import AlertSeverity, AlertStatus
from src.schemas.api_schemas import AlertCreate, AlertIngestResponse
from src.security_controls.sc1_sanitizer import InputSanitizer
from src.utils.timing import ExecutionTimer


class IngestionPipeline:
    """Processes raw telemetry into clean, scored alerts."""

    DEDUP_WINDOW_SECONDS: int = settings.INGESTION_DEDUP_WINDOW_SECONDS

    @staticmethod
    def compute_fingerprint(
        source: str,
        payload: Dict[str, Any],
        src_ip: Optional[str] = None,
        dst_ip: Optional[str] = None,
    ) -> str:
        hasher = hashlib.sha256()
        hasher.update(source.encode("utf-8"))
        if src_ip:
            hasher.update(src_ip.encode("utf-8"))
        if dst_ip:
            hasher.update(dst_ip.encode("utf-8"))
        hasher.update(json.dumps(payload, sort_keys=True, default=str).encode("utf-8"))
        return hasher.hexdigest()

    @classmethod
    async def process(
        cls,
        alert_in: AlertCreate,
        db: AsyncSession,
        redis: aioredis.Redis,
    ) -> AlertIngestResponse:
        timer = ExecutionTimer("ingestion_pipeline")

        with timer.stage("fingerprint_ms"):
            content_hash = cls.compute_fingerprint(
                source=alert_in.source.value,
                payload=alert_in.raw_payload,
                src_ip=alert_in.source_ip,
                dst_ip=alert_in.destination_ip,
            )

        dedup_key = f"dedup:{content_hash}"
        with timer.stage("redis_dedup_ms"):
            is_duplicate = bool(await redis.get(dedup_key))

            if is_duplicate:
                await redis.incr(f"count:dup:{content_hash}")
                return AlertIngestResponse(
                    id="deduplicated",
                    status="DEDUPLICATED",
                    taint_score=0.0,
                    is_injection_detected=False,
                    is_duplicate=True,
                    content_hash=content_hash,
                    queue_name=None,
                    execution_timings=timer.stop(),
                )

            await redis.set(dedup_key, "1", ex=cls.DEDUP_WINDOW_SECONDS)

        alert_id = str(uuid.uuid4())
        with timer.stage("sc1_sanitizer_ms"):
            sanitized_payload, taint_score, is_inj, _ = InputSanitizer.process_alert_payload(
                source=alert_in.source,
                raw_payload=alert_in.raw_payload,
                content_id=alert_id,
            )

        normalized_data = alert_in.normalized_data or {
            "alert_type": alert_in.source.value,
            "is_sanitized": True,
            "has_injection": is_inj,
        }

        with timer.stage("db_persist_ms"):
            db_alert = AlertModel(
                id=alert_id,
                source=alert_in.source,
                raw_payload=sanitized_payload,
                normalized_data=normalized_data,
                severity=alert_in.severity or AlertSeverity.MEDIUM,
                status=AlertStatus.NEW,
                taint_score=taint_score,
                source_ip=alert_in.source_ip,
                destination_ip=alert_in.destination_ip,
                user_account=alert_in.user_account,
                hostname=alert_in.hostname,
                content_hash=content_hash,
            )
            db.add(db_alert)
            await db.commit()
            await db.refresh(db_alert)

        with timer.stage("redis_queue_ms"):
            is_priority = (alert_in.severity == AlertSeverity.CRITICAL) or (taint_score >= 0.8)
            queue_name = "queue:ingestion:priority" if is_priority else "queue:ingestion:standard"
            await redis.rpush(queue_name, alert_id)

        timings = timer.stop()

        # #region agent log
        from src._agent_debug import agent_dbg
        agent_dbg(
            "ingestion_pipeline.py:process",
            "layer1 finished",
            {
                "alert_id": alert_id,
                "sc1_ran": True,
                "taint_score": taint_score,
                "queue_name": queue_name,
                "layer2_dispatched": False,
                "tagged_time": False,
                "tagged_priority": is_priority,
                "total_ms": timings["total_ms"],
            },
            "H2",
        )
        # #endregion

        return AlertIngestResponse(
            id=alert_id,
            status="INGESTED",
            taint_score=taint_score,
            is_injection_detected=is_inj,
            is_duplicate=False,
            content_hash=content_hash,
            queue_name=queue_name,
            execution_timings=timings,
        )
