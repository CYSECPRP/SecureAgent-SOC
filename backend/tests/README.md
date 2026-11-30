# Tests — Comprehensive Pytest Test Suite

Async test suite validating all layers of the SecureAgent-SOC backend using `pytest` + `pytest-asyncio`.

---

## Test Configuration

### `conftest.py`
Provides shared fixtures:
- **`client`** — `httpx.AsyncClient` with ASGI transport for API testing
- **`db_session`** — Isolated async database session with post-test cleanup (TRUNCATE CASCADE)
- Overrides FastAPI dependencies for test isolation

### `pytest.ini`
```ini
[pytest]
asyncio_mode = auto
```

---

## Test Files

| Test File | Coverage Area | Key Assertions |
|-----------|--------------|----------------|
| `test_agent_swarm.py` | Full LangGraph swarm flows | Specialist assignment, evidence collection, EGS=1.0, verdicts |
| `test_api.py` | REST API endpoints | HTTP status codes, response schemas |
| `test_autonomy_gate.py` | AEI autonomy levels (L1–L4) | Threshold-based tier assignment |
| `test_cmdb_graph.py` | N1 CMDB topology & path validation | Reachability, firewall rules, violation codes |
| `test_config_env.py` | Root `.env` & `.env.example` loading | Key parity, CWD-independent loading, URL assembly |
| `test_critique_agent.py` | N2 critique & static grounding | Hallucination detection, EGS formula, escalation |
| `test_database.py` | PostgreSQL ORM operations | CRUD, constraints, async sessions |
| `test_execution_timings.py` | Runtime profiling & timing headers | Per-stage & total execution timing across pipeline, swarm, and APIs |
| `test_governance_router.py` | Governance API endpoints | Trust scores, XAI-DAG, feedback |
| `test_health_router.py` | Health check endpoint | Service status reporting |
| `test_ingestion.py` | Layer 1 ingestion pipeline | Deduplication, taint scoring, queue routing |
| `test_ledger.py` | N4 hash chain & crypto signing | Chain integrity, Ed25519 signatures |
| `test_ledger_router.py` | Ledger API endpoints | Record retrieval, verification |
| `test_memory_guard.py` | SC3 Memory Poisoning Guard | High-taint benign blocks, EGS/evidence gating, injection leaks, cross-session downgrade, LoRA/Qdrant/API checks |
| `test_opa.py` | SC2 OPA policy enforcement | Tool access control, taint lineage |
| `test_rules_router.py` | Rules API endpoints | Generation, backtest, deploy |
| `test_rule_generator.py` | N5 Sigma/Suricata/YARA generation | Syntax correctness, IoC extraction |
| `test_sanitizer.py` | SC1 input sanitizer | Injection detection, taint computation |
| `test_sse_router.py` | SSE/Topology API | Path validation requests |
| `test_tools.py` | Agent tools execution | Tool output structure, evidence nodes |
| `test_watchdog.py` | N3 behavioral monitor | Rate limiting, freeze/unfreeze |
| `test_watchdog_router.py` | Watchdog API endpoints | Status, record, reset |
| `test_ws_router.py` | WebSocket endpoints | Connection, message exchange |
| `test_xai_dag.py` | XAI reasoning DAG generation | Node/edge structure, verdict mapping |
