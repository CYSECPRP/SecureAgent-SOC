# API — REST & WebSocket Endpoints

The FastAPI REST API (v1) and real-time WebSocket infrastructure serving the SecureAgent-SOC backend.

---

## Structure

```
api/
├── deps.py                  # Dependency injection (DB, Redis, Qdrant)
└── v1/
    ├── pipeline.py          # Master router assembler
    ├── router.py            # Backward-compatible re-export
    ├── websocket.py         # WebSocket ConnectionManager
    └── routes/
        ├── alerts.py        # Alert CRUD + triage trigger
        ├── governance.py    # Trust scores, XAI-DAG, analyst feedback
        ├── health.py        # System health check
        ├── ingestion.py     # Layer 1 alert ingestion endpoint
        ├── ledger.py        # N4 evidence ledger records & verification
        ├── rules.py         # N5 rule generation, backtest, deploy
        ├── security_controls.py # SC1–SC3 status & SC3 write validation/audit
        ├── sse.py           # N1 SSE topology & path validation
        ├── system.py        # System runtime execution timings
        ├── watchdog.py      # N3 agent watchdog status & control
        └── ws.py            # WebSocket live feed endpoint
```

---

## Dependency Injection (`deps.py`)

Provides FastAPI `Depends()` callables for:
- **`get_db()`** — Async PostgreSQL session via SQLAlchemy
- **`get_redis()`** — Async Redis client
- **`get_vector_db()`** — Async Qdrant client

---

## REST API Routes

### Health (`/health`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Returns system status, service connectivity, background method states |

### Alert Ingestion (`/ingest`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ingest` | Processes raw telemetry through Layer 1 pipeline (SC1 sanitization, dedup, priority queue) |

### Alerts (`/alerts`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/alerts` | List alerts with pagination and source filtering |
| GET | `/alerts/count` | Total alert count |
| POST | `/alerts/{id}/triage` | Trigger full multi-agent swarm triage on an alert |

### Governance (`/governance`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/governance/trust` | Current trust/EMA scores for all agents |
| GET | `/governance/xai-dag/{incident_id}` | Explainable AI reasoning DAG for an incident |
| POST | `/governance/feedback` | Submit analyst CONFIRM/OVERRIDE feedback |

### Rules (`/rules`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/rules/generate` | Generate Sigma/Suricata/YARA rules from IoCs |
| POST | `/rules/backtest` | Historical replay validation of a rule |
| POST | `/rules/deploy` | Deploy a validated rule to target engine |

### SSE / Topology (`/sse`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/sse/topology` | Full CMDB network topology graph |
| POST | `/sse/validate-path` | N1 attack path validation between hosts |

### Watchdog (`/watchdog`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/watchdog/status` | Agent behavioral status (invocation count, is_safe) |
| POST | `/watchdog/record` | Record a tool invocation for rate limiting |
| POST | `/watchdog/reset` | Admin unfreeze a frozen agent |

### Ledger (`/ledger`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ledger/records` | Retrieve signed evidence ledger entries |
| GET | `/ledger/verify` | Verify full hash-chain integrity |

### Security Controls (`/security-controls`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/security-controls/status` | Active status and SC3 runtime metrics across SC1–SC3 |
| POST | `/security-controls/sc3/validate-write` | Validate a candidate memory/database write against SC3 invariants |
| GET | `/security-controls/sc3/audit` | Retrieve recent SC3 validation and blocked-write audit entries |

### System Runtime (`/system`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/system/timings` | Per-operation runtime aggregates (`avg_ms`, `min_ms`, `max_ms`) & recent execution breakdowns |

---

## WebSocket

### Endpoint: `ws://localhost:8000/ws/soc-feed`

Streams real-time events to the analyst dashboard:
- `SYSTEM_CONNECTED` — Initial handshake
- `ALERT_RECEIVED` — New alert ingested
- `AGENT_STEP` — Agent processing step
- `CRITIQUE_DEBATE` — Adversarial debate round
- `VERDICT_FINALIZED` — Final triage verdict
- `LEDGER_COMMITTED` — Evidence committed to ledger

The `ConnectionManager` class manages multiple concurrent WebSocket connections with automatic dead-connection cleanup.
