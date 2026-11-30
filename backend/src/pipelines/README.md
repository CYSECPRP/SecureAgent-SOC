# Pipelines — Layer 1 Alert Ingestion

The ingestion pipeline that processes raw telemetry into clean, scored, and deduplicated alerts ready for multi-agent triage.

---

## `ingestion_pipeline.py` — IngestionPipeline

### Processing Flow

```
Raw Telemetry → SC1 Sanitizer → Deduplication → Taint Scoring → DB Insert → Priority Queue
```

### Steps

1. **Fingerprint Computation** — SHA-256 hash of (source + src_ip + dst_ip + payload) for deduplication
2. **Redis Deduplication** — Checks `dedup:{hash}` key with 600-second TTL window
3. **SC1 Sanitization** — Runs `InputSanitizer.process_alert_payload()`:
   - Regex-based prompt injection detection
   - Structural anomaly detection
   - Continuous taint score (τ) computation
4. **Database Persistence** — Creates `AlertModel` ORM record in PostgreSQL
5. **Priority Routing** — Routes to Redis queues:
   - `queue:ingestion:priority` — CRITICAL severity or τ ≥ 0.80
   - `queue:ingestion:standard` — All other alerts

### Deduplication Strategy
- Uses content-hash-based dedup with a configurable sliding window (default: 600s)
- Duplicate counter tracked via `count:dup:{hash}` for observability
- Returns `DEDUPLICATED` status without re-processing

### Output
Returns `AlertIngestResponse` with: `id`, `status`, `taint_score`, `is_injection_detected`, `is_duplicate`, `content_hash`, `queue_name`
