# Backend — SecureAgent-SOC

The Python backend powering the SecureAgent-SOC multi-agent Security Operations Center framework. Built on **FastAPI**, orchestrated by **LangGraph**, and secured by five novel background verification methods (N1–N5).

---

## Directory Structure

```
backend/
├── src/
│   ├── main.py                  # FastAPI application entry point & lifespan
│   ├── config.py                # Centralized Pydantic settings (env-driven)
│   ├── _agent_debug.py          # NDJSON session debug logger
│   ├── agents/                  # LangGraph multi-agent swarm
│   ├── api/                     # REST API (v1) + WebSocket endpoints
│   ├── background_methods/      # N1, N3, N4 background verification engines
│   ├── governance/              # Autonomy gating, trust, XAI, LoRA feedback
│   ├── pipelines/               # Layer 1 ingestion pipeline
│   ├── rules/                   # N5 auto rule generator (Sigma/Suricata/YARA)
│   ├── schemas/                 # Pydantic models, enums, SQLAlchemy ORM tables
│   ├── security_controls/       # SC1 sanitizer, SC2 OPA policies, SC3 memory guard
│   ├── storage/                 # PostgreSQL, Redis, Qdrant connectors
│   └── tools/                   # Specialist agent tool definitions
│   └── utils/                   # ExecutionTimer & TimingRegistry profiler
├── tests/                       # Pytest async test suite (20+ test files)
├── scripts/                     # Utility scripts (probe workflow, reset data)
├── requirements.txt             # Python dependencies
└── pytest.ini                   # Pytest configuration
```

---

## Key Technologies

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Web Framework | FastAPI + Uvicorn | Async REST API & WebSocket server |
| Agent Orchestration | LangGraph (StateGraph) | Multi-agent swarm with conditional edges |
| LLM Engine | Ollama (Qwen2.5:7B) | Local AI reasoning for each specialist |
| Database | PostgreSQL + AsyncPG | Alert & incident persistent storage |
| Cache & Queue | Redis | Deduplication, priority queuing |
| Vector Search | Qdrant | Semantic similarity search on alerts/rules |
| Policy Engine | Open Policy Agent (OPA) | Tool-access control & taint-lineage policies |
| Graph Analysis | NetworkX | CMDB topology & attack path validation |
| Cryptography | Ed25519 + SHA-256 | Tamper-proof evidence ledger signing |

---

## Application Startup

The `lifespan` context manager in `main.py` initializes all services in sequence:

1. **PostgreSQL** — Creates ORM tables via SQLAlchemy async engine
2. **Redis** — Establishes async connection and verifies with PING
3. **Qdrant** — Creates vector collections (`soc_alerts`, `soc_rules`)
4. **OPA** — Loads Rego policy bundles for tool access control

```bash
cd backend
pip install -r requirements.txt
python -m src.main
# Server starts at http://127.0.0.1:8000
```

---

## Configuration

All settings are managed via `src/config.py` using `pydantic-settings`. Environment variables can be set in the root `.env` file:

| Variable | Default | Description |
|----------|---------|-------------|
| `LLM_PROVIDER` | `ollama` | LLM backend: `mock`, `ollama`, or `vllm` |
| `LLM_MODEL` | `qwen2.5:7b` | Model name for Ollama |
| `POSTGRES_DB` | `secureagent_soc` | Database name |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection string |
| `QDRANT_HOST` | `localhost` | Qdrant vector DB host |
| `OPA_URL` | `http://localhost:8181` | OPA policy engine URL |
| `AEI_AUTOCLOSE_THRESHOLD` | `0.85` | Confidence threshold for auto-close |
| `TAINT_CONTAINMENT_THRESHOLD` | `0.40` | Taint score above which human approval is required |

---

## Running Tests

```bash
cd backend
pytest -v
```

The test suite covers:
- Multi-agent swarm end-to-end flows (phishing, triage, malware, threat intel)
- N1 CMDB graph validation & attack path rejection
- N2 critique agent and static grounding verification
- N3 agent watchdog behavioral monitoring
- N4 evidence ledger cryptographic signing/verification
- N5 rule generation and syntax validation
- SC1 input sanitizer (prompt injection detection)
- SC2 OPA policy enforcement
- SC3 memory poisoning guard (write-time invariant enforcement across verdicts, XAI DAGs, LoRA feedback, and Qdrant)
- All REST API routes (alerts, ingestion, governance, ledger, rules, security-controls, SSE, WebSocket)
