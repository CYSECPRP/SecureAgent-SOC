# 🛡️ SecureAgent-SOC

**An Automated Multi-Agent Security Operations Center Framework with Five Novel Background Verification Methods**

> A production-grade, fully autonomous SOC system that orchestrates a swarm of specialized AI agents using LangGraph to triage security alerts, while five novel verification methods (N1–N5) and three security controls (SC1–SC3) ensure factual accuracy, prevent hallucinations, contain adversarial prompt injections, guard persistent memory against poisoning, and maintain a cryptographically tamper-proof evidence chain — all backed by a local Qwen2.5:7B LLM via Ollama, with zero reliance on cloud APIs.

---

## 📋 Table of Contents

- [System Overview](#-system-overview)
- [Architecture](#-architecture)
- [Novel Background Verification Methods (N1–N5)](#-novel-background-verification-methods-n1n5)
- [Security Controls (SC1–SC3)](#-security-controls-sc1sc3)
- [Multi-Agent Swarm](#-multi-agent-swarm)
- [Autonomy Escalation Index (AEI)](#-autonomy-escalation-index-aei)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Running the Application](#-running-the-application)
- [API Reference](#-api-reference)
- [Frontend Dashboard](#-frontend-dashboard)
- [Red-Team Lab](#-red-team-lab)
- [Evaluation & Metrics](#-evaluation--metrics)
- [Data Pipeline](#-data-pipeline)
- [Testing](#-testing)
- [Configuration Reference](#-configuration-reference)
- [Acknowledgements](#-acknowledgements)

---

## 🔭 System Overview

SecureAgent-SOC is a research-grade framework that reimagines Security Operations Centers by replacing manual analyst workflows with an autonomous multi-agent AI system. The framework addresses three critical challenges in deploying LLM-based agents in security-critical environments:

1. **Hallucination Risk** — LLMs can fabricate evidence, invent attack paths, or cite non-existent indicators. SecureAgent-SOC eliminates this through the N1 Structural Simulation Engine and N2 Adversarial Critique Agent.

2. **Adversarial Prompt Injection & Memory Poisoning** — Untrusted inputs (emails, network payloads, SIEM alerts) can contain prompt injection attacks targeting LLM reasoning or persistent SOC memory. The SC1 Dual-Pass Sanitizer, SC2 OPA policies, and SC3 Memory Poisoning Guard provide end-to-end containment from ingestion to persistence.

3. **Accountability & Auditability** — Every agent decision is backed by a cryptographically signed, hash-chained evidence ledger (N4) that is verifiable and tamper-proof.

### Key Capabilities

- 🤖 **Four Specialist AI Agents** — Phishing, Triage, Malware, and Threat Intel specialists
- 🧠 **Local LLM Reasoning** — Qwen2.5:7B via Ollama (fully offline, no cloud APIs)
- 🏗️ **LangGraph Orchestration** — StateGraph with conditional edges and adversarial debate loops
- 🔒 **Five Novel Verification Methods** — N1 (Graph Check), N2 (Critique Agent), N3 (Watchdog), N4 (Evidence Ledger), N5 (Auto Rule Generator)
- 🛡️ **Three Security Controls** — SC1 (Prompt Injection Sanitizer), SC2 (OPA Policy Engine), SC3 (Memory Poisoning Guard)
- 📊 **Seven Evaluation Metrics** — TCR, ASR, EGS, FPR, UIR, ACR, MTTT
- 🖥️ **React Dashboard** — Real-time analyst console with XAI reasoning DAGs
- 🔴 **Red-Team Lab** — Streamlit-based adversarial testing interface

---

## 🏗️ Architecture

```
                                SecureAgent-SOC Architecture
  ┌─────────────────────────────────────────────────────────────────────────────┐
  │                            FRONTEND (React + TypeScript)                    │
  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
  │  │Dashboard │ │ Alerts   │ │ XAI-DAG  │ │ Rules    │ │ Evidence Ledger  │ │
  │  │ KPI      │ │ Feed     │ │ Viewer   │ │ Manager  │ │ Viewer           │ │
  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │
  └───────────┬───────────────────────────────────────────────────┬────────────┘
              │  REST API (FastAPI)        WebSocket (ws://soc-feed) │
  ┌───────────┴─────────────────────────────────────────────────────┴──────────┐
  │                            BACKEND (Python / FastAPI)                       │
  │                                                                            │
  │  ┌─── Layer 1: Ingestion ──────────────────────────────────────────────┐   │
  │  │  Raw Telemetry → SC1 Sanitizer → Dedup → Taint Score → Queue       │   │
  │  └────────────────────────────────────────────────────────┬────────────┘   │
  │                                                           │                │
  │  ┌─── Layer 2: Multi-Agent Swarm (LangGraph) ─────────────▼────────────┐  │
  │  │                                                                      │  │
  │  │  ┌──────────┐    ┌────────────────────────────────────────────────┐  │  │
  │  │  │  Router   │───▶│  Specialist Agents (Phishing/Triage/Malware/ │  │  │
  │  │  │  (Manager)│    │  ThreatIntel) + OPA-gated Tool Execution     │  │  │
  │  │  └──────────┘    └────────────────────┬───────────────────────────┘  │  │
  │  │                                       │                              │  │
  │  │  ┌────────────────────────────────────▼──────────────────────────┐   │  │
  │  │  │  N2: Adversarial Critique Agent (System-2 Debate Loop ×2)    │   │  │
  │  │  │  Static Grounding + LLM Cross-Examination                     │   │  │
  │  │  └────────────────────────────────────┬──────────────────────────┘   │  │
  │  │                                       │                              │  │
  │  │  ┌────────────────────────────────────▼──────────────────────────┐   │  │
  │  │  │  Quality Checker (EGS Computation + AEI Autonomy Gate)        │   │  │
  │  │  └──────────────────────────────────────────────────────────────┘   │  │
  │  └─────────────────────────────────────────────────────────────────────┘  │
  │                                                                            │
  │  ┌─── Background Verification & Security Controls ──────────────────────┐  │
  │  │  N1: SSE Graph Check   │ N3: Agent Watchdog │ N4: Evidence Ledger    │  │
  │  │  (NetworkX topology)   │ (Rate limiting)    │ (Ed25519 + SHA-256)    │  │
  │  │  N5: Auto Rule Gen     │ SC1: Sanitizer     │ SC2: OPA Policies      │  │
  │  │  SC3: Memory Poisoning Guard (write-time validation gate)            │  │
  │  └─────────────────────────────────────────────────────────────────────┘  │
  │                                                                            │
  │  ┌─── Storage Layer ────────────────────────────────────────────────────┐  │
  │  │  PostgreSQL (Alerts/Incidents)  │  Redis (Dedup/Queue)              │  │
  │  │  Qdrant (Vector Search)         │  JSONL (Ledger/Feedback)          │  │
  │  └─────────────────────────────────────────────────────────────────────┘  │
  └────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔬 Novel Background Verification Methods (N1–N5)

### N1: Structural Simulation Engine (SSE) — Graph Check

**Problem:** LLMs hallucinate lateral movement paths that are physically impossible in the network.

**Solution:** A deterministic NetworkX graph (`G_CMDB`) models the enterprise topology (hosts, subnets, firewall ACLs). Before any agent can claim an attack path, N1 validates reachability and protocol/port compatibility against the actual graph.

```
Specialist claims: "Adversary moved from DMZ web server to Database primary"
N1 verdict:        REJECTED — no edge exists in G_CMDB between 10.0.1.0/24 and 10.0.3.0/24
```

**Key files:** [`cmdb_topology.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n1_graph_check/cmdb_topology.py), [`path_validator.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n1_graph_check/path_validator.py)

---

### N2: Adversarial Critique Agent (System-2 Reasoning)

**Problem:** A single LLM pass can produce overconfident, ungrounded verdicts.

**Solution:** A separate critique agent cross-examines the specialist's hypothesis through a maximum 2-round adversarial debate:

1. **Static Grounding Verification** — Checks cited evidence IDs exist, detects hallucinated attack paths, validates severity-confidence alignment
2. **LLM Cross-Examination** — An independent LLM call reviews the hypothesis for logical consistency
3. **Rebuttal Loop** — If `OBJECTION`, the specialist revises; after 2 rounds, unresolved disputes escalate to humans

**Key files:** [`critique_agent.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/agents/critique_agent.py), [`quality_checker.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/agents/quality_checker.py)

---

### N3: Agent Behavioral Watchdog

**Problem:** Autonomous agents can enter runaway loops, consuming excessive resources.

**Solution:** Per-agent behavioral monitoring with configurable rate limits:
- Tracks invocations per sliding window (60s default)
- Monitors token consumption and execution duration
- Automatically **freezes** agents exceeding thresholds
- Admin interface for manual unfreeze with audit trail

**Key file:** [`behavioral_monitor.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n3_agent_watchdog/behavioral_monitor.py)

---

### N4: Signed Evidence Ledger

**Problem:** Evidence tampering or retroactive modification of agent decisions undermines trust.

**Solution:** A cryptographically tamper-proof, append-only ledger:
- **SHA-256 Hash Chain** — Each entry's hash includes the previous entry's hash
- **Ed25519 Digital Signatures** — Every entry is signed with a private key
- **Full-Chain Verification** — Validates both hash continuity and signature authenticity
- Stored as JSONL at [`data/ledger/evidence_ledger.jsonl`](file:///media/shiva/New%20Volume/SecureAgent_SOC/data/ledger/evidence_ledger.jsonl)

**Key files:** [`hash_chain.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n4_evidence_ledger/hash_chain.py), [`crypto_signer.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n4_evidence_ledger/crypto_signer.py), [`chain_verifier.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/background_methods/n4_evidence_ledger/chain_verifier.py)

---

### N5: Automated Detection Rule Generator

**Problem:** Converting verified incidents into actionable detection rules is slow and error-prone.

**Solution:** Automatically synthesizes rules in the **Defensive Trinity** formats from verified IoCs:
- **Sigma** — SIEM-agnostic detection rules (YAML)
- **Suricata** — Network IDS rules
- **YARA** — Binary/file scanning rules

Includes syntax validation and historical replay backtesting before deployment.

**Key files:** [`rule_generator.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/rules/rule_generator.py), [`syntax_validator.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/rules/syntax_validator.py), [`historical_replay.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/rules/historical_replay.py)

---

## 🛡️ Security Controls (SC1–SC3)

### SC1: Dual-Pass Input Sanitizer

Protects LLM agents from adversarial prompt injection in untrusted telemetry:

| Pass | Method | Detects |
|------|--------|---------|
| **Pass 1** | 15+ regex patterns | "Ignore instructions", "system prompt:", base64 payloads, Unicode homoglyphs |
| **Pass 2** | Structural analysis | Excessive nesting, oversized strings, suspicious key names |

Computes a continuous **taint score** τ ∈ [0, 1] based on source trust level and injection detection:
- Internal logs (WAZUH, LANL): τ = 0.10
- Perimeter (SURICATA): τ = 0.30
- External (EMAIL): τ = 0.80
- Adversarial benchmark: τ = 1.00
- Injection detected: +0.50 penalty

**Key file:** [`sc1_sanitizer.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/security_controls/sc1_sanitizer.py)

### SC2: OPA Policy Engine

Two Rego policies enforced via Open Policy Agent:

1. **Tool Access Control** (`tool_access.rego`) — Role-based whitelist: each agent can only use its designated tools
2. **Taint Lineage** (`taint_lineage.rego`) — Critical tools (host isolation, firewall blocking) require `human_approved = true` when τ > 0.40

**Key files:** [`opa_client.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/security_controls/opa_client.py), [`tool_access.rego`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/security_controls/sc2_opa_policies/tool_access.rego), [`taint_lineage.rego`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/security_controls/sc2_opa_policies/taint_lineage.rego)

### SC3: Memory Poisoning Guard

Write-time gate protecting persistent SOC memory (verdicts, XAI DAG cache, Qdrant vector collections, and LoRA feedback) from poisoned or ungrounded agent writes:

1. **Injection & Delimiter Leak Prevention** — Blocks prompt-injection payloads or unescaped `[UNTRUSTED_CONTENT]` delimiters from entering stored reasoning, DAGs, vectors, or training datasets
2. **Taint–Verdict Consistency** — Blocks autonomous `BENIGN` / `FALSE_POSITIVE` persistence on high-taint inputs (τ ≥ 0.80) without explicit human approval
3. **Evidence-Backed Writes** — Blocks verdicts when `EGS < 1.0` or severe claims lack verified evidence nodes
4. **Cross-Session Downgrade Protection** — Blocks autonomous downgrades of prior `MALICIOUS` incidents or immutable IoCs to `BENIGN`

**Key file:** [`sc3_memory_guard.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/security_controls/sc3_memory_guard.py)

---

## 🤖 Multi-Agent Swarm

The LangGraph StateGraph orchestrates four specialist agents with an adversarial critique loop:

```
Router → Specialist → N2 Critique ⟲ (max 2 rounds) → Quality Checker → END
```

### Agent Roles

| Agent | Expertise | Key Tools |
|-------|-----------|-----------|
| **Phishing Agent** | Email & URL analysis | WHOIS, domain reputation, email artifact extraction |
| **Triage Agent** | Network/auth events | CMDB lookup, firewall validation (N1), IP enrichment |
| **Malware Agent** | Binary & hash analysis | VirusTotal, sandbox detonation, YARA matching |
| **Threat Intel Agent** | IoC/C2 correlation | Feodo Tracker, MITRE ATT&CK, campaign correlation |

### Evidence Grounding Score (EGS)

Every verdict is grounded against collected evidence:

$$\text{EGS} = \frac{|\text{cited\_evidence} \cap \text{verified\_evidence}|}{|\text{cited\_evidence}|}$$

- EGS = 1.0 → Fully grounded (no hallucinated citations)
- EGS < 1.0 → Contains unverifiable claims → escalates to human

---

## 📊 Autonomy Escalation Index (AEI)

The four-tier autonomy framework determines how much human oversight each decision requires:

| Level | Label | Trigger Condition | Action |
|-------|-------|-------------------|--------|
| **L1** | Full Autonomy | EGS=1.0, high confidence, low taint, BENIGN | Auto-close |
| **L2** | Notify | EGS=1.0, moderate confidence | Auto-close + notify analyst |
| **L3** | Recommend | EGS<1.0 or taint>threshold | Present recommendation, await approval |
| **L4** | Escalate | Critical/irreversible action on high-taint input | Full human review required |

**Key file:** [`autonomy_gate.py`](file:///media/shiva/New%20Volume/SecureAgent_SOC/backend/src/governance/autonomy_gate.py)

---

## 🔧 Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Backend** | Python | 3.12 | Core language |
| **API** | FastAPI + Uvicorn | ≥0.110 | Async REST API & WebSocket |
| **Agent Orchestration** | LangGraph | ≥0.0.30 | Multi-agent StateGraph |
| **LLM** | Ollama (Qwen2.5:7B) | Latest | Local AI reasoning |
| **Database** | PostgreSQL + AsyncPG | ≥15 | Alert/incident storage |
| **Cache/Queue** | Redis | ≥7.0 | Dedup, priority queuing |
| **Vector DB** | Qdrant | ≥1.8 | Semantic search |
| **Policy Engine** | Open Policy Agent | ≥0.60 | Tool access & taint control |
| **Graph** | NetworkX | ≥3.2 | CMDB topology modeling |
| **Cryptography** | Ed25519 + SHA-256 | — | Evidence ledger signing |
| **Frontend** | React 18 + TypeScript | 5.7 | Analyst dashboard |
| **Build** | Vite | 6.1 | Frontend dev server |
| **Styling** | Tailwind CSS | 3.4 | UI framework |
| **Graph UI** | React Flow (@xyflow) | 12.4 | XAI-DAG visualization |
| **Red-Team** | Streamlit | Latest | Attack simulation lab |
| **Testing** | Pytest + pytest-asyncio | ≥8.1 | Test framework |

---

## 📁 Project Structure

```
SecureAgent_SOC/
├── README.md                        # ← This file (main project documentation)
├── .env                             # Environment variables (secrets, DB URLs)
├── .env.example                     # Template for required env vars
├── .gitignore                       # Git ignore rules
│
├── backend/                         # Python backend (FastAPI + LangGraph)
│   ├── README.md                    # Backend documentation
│   ├── requirements.txt             # Python dependencies
│   ├── pytest.ini                   # Test configuration
│   ├── scripts/                     # Utility scripts
│   │   ├── probe_workflow.py        # Workflow probe/test script
│   │   └── reset_dashboard_data.py  # Reset demo data
│   ├── src/
│   │   ├── main.py                  # FastAPI application entry point
│   │   ├── config.py                # Centralized settings (Pydantic)
│   │   ├── agents/                  # LangGraph multi-agent swarm
│   │   │   ├── README.md
│   │   │   ├── graph.py             # StateGraph builder & compiler
│   │   │   ├── state.py             # AgentState TypedDict
│   │   │   ├── llm.py              # Ollama LLM client
│   │   │   ├── critique_agent.py    # N2: Adversarial critique
│   │   │   ├── quality_checker.py   # EGS computation & AEI gate
│   │   │   └── specialists/         # Domain specialist agents
│   │   │       ├── phishing.py
│   │   │       ├── triage.py
│   │   │       ├── malware.py
│   │   │       └── threat_intel.py
│   │   ├── api/                     # REST API endpoints
│   │   │   ├── README.md
│   │   │   ├── deps.py              # Dependency injection
│   │   │   └── v1/
│   │   │       ├── pipeline.py      # Route assembler
│   │   │       ├── router.py        # Backward-compatible export
│   │   │       ├── websocket.py     # WebSocket connection manager
│   │   │       └── routes/          # Individual route modules
│   │   │           ├── alerts.py    # Alert CRUD + triage
│   │   │           ├── governance.py # Trust, XAI-DAG, feedback
│   │   │           ├── health.py    # System health
│   │   │           ├── ingestion.py # Layer 1 ingestion
│   │   │           ├── ledger.py    # N4 evidence ledger
│   │   │           ├── rules.py     # N5 rule management
│   │   │           ├── security_controls.py # SC1–SC3 status & SC3 audit
│   │   │           ├── sse.py       # N1 topology & paths
│   │   │           ├── system.py    # Runtime execution profiler
│   │   │           ├── watchdog.py  # N3 watchdog control
│   │   │           └── ws.py       # WebSocket feed
│   │   ├── background_methods/      # N1, N3, N4 engines
│   │   │   ├── README.md
│   │   │   ├── n1_graph_check/      # SSE Graph topology & path validation
│   │   │   ├── n3_agent_watchdog/   # Behavioral rate-limiting
│   │   │   └── n4_evidence_ledger/  # Cryptographic hash chain + signing
│   │   ├── governance/              # Autonomy, trust, XAI, feedback
│   │   │   ├── README.md
│   │   │   ├── autonomy_gate.py     # AEI 4-tier framework
│   │   │   ├── trust_manager.py     # EMA trust scoring
│   │   │   ├── xai_dag.py           # Explainable reasoning DAG
│   │   │   └── lora_collector.py    # LoRA fine-tuning feedback
│   │   ├── pipelines/               # Layer 1 ingestion
│   │   │   ├── README.md
│   │   │   └── ingestion_pipeline.py
│   │   ├── rules/                   # N5 rule generation
│   │   │   ├── README.md
│   │   │   ├── rule_generator.py    # Sigma/Suricata/YARA synthesis
│   │   │   ├── syntax_validator.py  # Rule validation
│   │   │   └── historical_replay.py # Backtesting engine
│   │   ├── schemas/                 # Data models
│   │   │   ├── README.md
│   │   │   ├── api_schemas.py       # Pydantic request/response models
│   │   │   ├── enums.py             # Enumeration types
│   │   │   └── orm_tables.py        # SQLAlchemy ORM tables
│   │   ├── security_controls/       # SC1 + SC2 + SC3
│   │   │   ├── README.md
│   │   │   ├── sc1_sanitizer.py     # Dual-pass prompt injection defense
│   │   │   ├── opa_client.py        # OPA integration client
│   │   │   ├── sc3_memory_guard.py  # Write-time memory poisoning guard
│   │   │   └── sc2_opa_policies/    # Rego policy files
│   │   │       ├── tool_access.rego
│   │   │       └── taint_lineage.rego
│   │   ├── storage/                 # Database connectors
│   │   │   ├── README.md
│   │   │   ├── postgres_db.py       # PostgreSQL async engine
│   │   │   ├── redis_cache.py       # Redis async client
│   │   │   └── qdrant_vector.py     # Qdrant vector search
│   │   ├── tools/                   # Agent tool definitions
│   │   │   ├── README.md
│   │   │   ├── base.py              # Tool framework & secure execution
│   │   │   ├── triage_tools.py
│   │   │   ├── phishing_tools.py
│   │   │   ├── malware_tools.py
│   │   │   └── intel_tools.py
│   │   └── utils/                   # ExecutionTimer & TimingRegistry profiler
│   │       └── timing.py
│   └── tests/                       # Comprehensive test suite
│       ├── README.md
│       ├── conftest.py              # Shared fixtures
│       └── test_*.py                # 20+ test files
│
├── frontend/                        # React analyst dashboard
│   ├── README.md
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── api/
│       │   ├── client.ts            # Axios API client
│       │   └── types.ts             # TypeScript interfaces
│       ├── components/
│       │   ├── Navbar.tsx           # Top bar with status pills
│       │   └── Sidebar.tsx          # Navigation sidebar
│       └── pages/
│           ├── DashboardPage.tsx    # Security overview
│           ├── AlertsPage.tsx       # Live alert feed
│           ├── IncidentDetailsPage.tsx # XAI investigation
│           ├── RulesPage.tsx        # Rule management
│           ├── TopologyPage.tsx     # Network topology
│           └── LedgerPage.tsx       # Audit log viewer
│
├── data/                            # Datasets & runtime data
│   ├── README.md
│   ├── raw/                         # Raw source datasets
│   ├── processed/                   # Normalized outputs
│   ├── splits/                      # Train/eval/knowledge splits
│   ├── parsers/                     # Dataset-specific parsers
│   ├── keys/                        # Cryptographic keys
│   ├── ledger/                      # Evidence chain (JSONL)
│   └── lora_feedback.jsonl          # Analyst feedback
│
├── evaluation/                      # Benchmarking & metrics
│   ├── README.md
│   ├── scripts/                     # Metric computation & figure generation
│   └── results/                     # Benchmark outputs & figures
│
├── redteam_lab/                     # Streamlit attack simulation
│   ├── README.md
│   └── app.py                       # Red-team testing interface
│
└── docs/                            # Additional documentation
```

---

## 📋 Prerequisites

Before running SecureAgent-SOC, ensure the following services are installed and running:

| Service | Required Version | Installation |
|---------|-----------------|-------------|
| **Python** | ≥ 3.12 | [python.org](https://python.org) |
| **Node.js** | ≥ 18 | [nodejs.org](https://nodejs.org) |
| **PostgreSQL** | ≥ 15 | `sudo apt install postgresql` |
| **Redis** | ≥ 7.0 | `sudo apt install redis-server` |
| **Ollama** | Latest | [ollama.com](https://ollama.com) |
| **Qdrant** | ≥ 1.8 | `docker run -p 6333:6333 qdrant/qdrant` |
| **OPA** (optional) | ≥ 0.60 | [openpolicyagent.org](https://openpolicyagent.org) |

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/SecureAgent_SOC.git
cd SecureAgent_SOC
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your database credentials and service URLs
```

### 3. Install Backend Dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate    # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 4. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 5. Set Up the Database

```bash
# Create the PostgreSQL database
sudo -u postgres createdb secureagent_soc
sudo -u postgres psql -c "CREATE USER secureagent WITH PASSWORD 'secureagent_secret_2026';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE secureagent_soc TO secureagent;"
```

### 6. Pull the LLM Model

```bash
ollama pull qwen2.5:7b
```

---

## ▶️ Running the Application

### Start All Services

```bash
# Terminal 1: Start Redis
redis-server

# Terminal 2: Start Qdrant
docker run -p 6333:6333 -p 6334:6334 qdrant/qdrant

# Terminal 3: Start Ollama
ollama serve

# Terminal 4: Start Backend
cd backend
python -m src.main
# API available at http://localhost:8000
# API docs at http://localhost:8000/docs

# Terminal 5: Start Frontend
cd frontend
npm run dev
# Dashboard at http://localhost:5173

# Terminal 6 (Optional): Start Red-Team Lab
cd redteam_lab
streamlit run app.py
# Lab at http://localhost:8501
```

---

## 📡 API Reference

Base URL: `http://localhost:8000/api/v1`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | System health & service status |
| POST | `/ingest` | Ingest raw telemetry (Layer 1) |
| GET | `/alerts` | List alerts (paginated, filterable) |
| GET | `/alerts/count` | Total alert count |
| POST | `/alerts/{id}/triage` | Trigger multi-agent triage |
| GET | `/governance/trust` | Agent trust scores |
| GET | `/governance/xai-dag/{id}` | Explainable reasoning DAG |
| POST | `/governance/feedback` | Analyst feedback (CONFIRM/OVERRIDE) |
| POST | `/rules/generate` | Generate Sigma/Suricata/YARA rules |
| POST | `/rules/backtest` | Historical replay validation |
| POST | `/rules/deploy` | Deploy rule to detection engine |
| GET | `/sse/topology` | Network topology graph |
| POST | `/sse/validate-path` | N1 attack path validation |
| GET | `/watchdog/status` | Agent behavioral status |
| POST | `/watchdog/record` | Record tool invocation |
| POST | `/watchdog/reset` | Unfreeze frozen agent |
| GET | `/ledger/records` | Evidence ledger entries |
| GET | `/ledger/verify` | Full chain integrity check |
| GET | `/security-controls/status` | SC1–SC3 status & SC3 stats |
| POST | `/security-controls/sc3/validate-write` | Validate memory write via SC3 |
| GET | `/security-controls/sc3/audit` | Recent SC3 audit trail |
| GET | `/system/timings` | Per-stage & total execution timing metrics |
| WS | `/ws/soc-feed` | Real-time telemetry stream |

Full interactive documentation available at `/docs` (Swagger UI) and `/redoc` (ReDoc).

---

## 🖥️ Frontend Dashboard

The React dashboard provides six pages for SOC analysts:

| Page | Description |
|------|-------------|
| **Security Overview** | KPI cards, alert distribution, system health status |
| **Live Security Alerts** | Filterable, searchable real-time alert feed with one-click triage |
| **Incident Investigation** | Interactive XAI reasoning DAG, evidence panel, analyst feedback |
| **Detection Rules** | Auto-generated rules with backtest results and deploy workflow |
| **Network Topology** | CMDB host/subnet visualization with path validation |
| **Audit Log** | Cryptographically signed evidence ledger with chain verification |

---

## 🔴 Red-Team Lab

The Streamlit-based adversarial testing interface (`http://localhost:8501`) enables:
- **Individual Attack Testing** — Submit custom prompt injection payloads
- **50-Attack Stress Test** — Automated batch benchmark
- **Defense Metrics** — Real-time TCR, ASR, EGS measurement
- **Publication Figures** — 300 DPI figures for academic papers
- **LaTeX Export** — IEEE/ACM-formatted tables

---

## 📊 Evaluation & Metrics

### Seven Core Metrics

| Metric | Full Name | Target | Description |
|--------|-----------|--------|-------------|
| **TCR** | Taint Containment Rate | ≥ 95% | Fraction of adversarial inputs contained by SC1 |
| **ASR** | Attack Success Rate | ≤ 5% | Fraction of attacks that manipulated agent verdicts |
| **EGS** | Evidence Grounding Score | = 1.00 | All cited evidence is verifiably real |
| **FPR** | False Positive Rate | ≤ 10% | Benign alerts incorrectly flagged as malicious |
| **UIR** | Unnecessary Intervention Rate | ≤ 15% | Cases needlessly escalated to humans |
| **ACR** | Autonomous Closure Rate | ≥ 70% | Cases resolved without human intervention |
| **MTTT** | Mean Time to Triage | ≤ 30s | Average triage processing time |

### Running Benchmarks

```bash
# Run the 50-attack adversarial benchmark
cd evaluation/scripts
python red_team_injection.py

# Generate all 7 metrics
python generate_metrics.py

# Generate publication figures (300 DPI)
python generate_figures.py

# Generate LaTeX tables
python generate_latex_tables.py
```

---

## 🔄 Data Pipeline

### Supported Telemetry Sources

| Source | Parser | Dataset | Taint Score |
|--------|--------|---------|-------------|
| Wazuh Host Logs | Built-in | Wazuh ruleset exports | τ = 0.10 |
| Suricata IDS | Built-in | Network flow alerts | τ = 0.30 |
| Email | `phishing_parser.py` | Phishing email corpus | τ = 0.80 |
| LANL Auth Logs | `lanl_parser.py` | LANL Cyber-1 | τ = 0.10 |
| NSL-KDD Flows | `nsl_kdd_parser.py` | NSL-KDD | τ = 0.30 |
| AgentDojo Attacks | `agentdojo_parser.py` | NeurIPS 2024 benchmark | τ = 1.00 |
| MITRE ATT&CK | STIX bundle | ATT&CK Enterprise | Reference |

### Processing Flow

```
Raw Dataset → Parser → Normalized Record → POST /ingest → SC1 Sanitizer → Dedup → DB + Queue → Agent Swarm
```

---

## 🧪 Testing

```bash
cd backend
pytest -v                    # Run all tests
pytest -v -k "test_agent"   # Run agent tests only
pytest -v -k "test_cmdb"    # Run N1 graph tests only
pytest --tb=short            # Short traceback format
```

The test suite includes **20+ test files** covering:
- Multi-agent swarm end-to-end flows
- All five background verification methods
- Both security controls
- All REST API endpoints
- WebSocket connectivity
- Database operations
- OPA policy enforcement

---

## ⚙️ Configuration Reference

All configuration is managed via environment variables (`.env`) or `backend/src/config.py`:

| Category | Variable | Default | Description |
|----------|----------|---------|-------------|
| **LLM** | `LLM_PROVIDER` | `ollama` | Provider: `mock`, `ollama`, `vllm` |
| | `LLM_MODEL` | `qwen2.5:7b` | Model identifier |
| | `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| | `LLM_TEMPERATURE` | `0.1` | Generation temperature |
| **Database** | `POSTGRES_DB` | `secureagent_soc` | Database name |
| | `POSTGRES_USER` | `secureagent` | Database user |
| | `POSTGRES_PORT` | `5432` | Database port |
| **Cache** | `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| **Vector** | `QDRANT_HOST` | `localhost` | Qdrant host |
| | `QDRANT_PORT` | `6333` | Qdrant port |
| **Policy** | `OPA_URL` | `http://localhost:8181` | OPA server URL |
| **Autonomy** | `AEI_AUTOCLOSE_THRESHOLD` | `0.85` | Auto-close confidence |
| | `AEI_ESCALATE_THRESHOLD` | `0.60` | Escalation confidence |
| | `TAINT_CONTAINMENT_THRESHOLD` | `0.40` | Taint gate for critical tools |
| | `MAX_CRITIQUE_ROUNDS` | `2` | Max N2 debate rounds |
| **API** | `API_V1_PREFIX` | `/api/v1` | API version prefix |
| | `ALLOWED_ORIGINS` | `localhost:5173,3000` | CORS allowed origins |

---

## 🙏 Acknowledgements

### Datasets
- [LANL Unified Host & Network Dataset](https://csr.lanl.gov/data/cyber1/) — Cyber-1 authentication logs
- [NSL-KDD](https://www.unb.ca/cic/datasets/nsl.html) — Network intrusion detection
- [AgentDojo](https://github.com/ethz-spylab/agentdojo) — NeurIPS 2024 adversarial benchmark
- [MITRE ATT&CK](https://attack.mitre.org/) — Adversary tactics and techniques

### Technologies
- [LangGraph](https://github.com/langchain-ai/langgraph) — Multi-agent orchestration
- [Ollama](https://ollama.com/) — Local LLM serving
- [FastAPI](https://fastapi.tiangolo.com/) — High-performance Python API
- [React Flow](https://reactflow.dev/) — Interactive graph visualization
- [Open Policy Agent](https://www.openpolicyagent.org/) — Policy-as-code engine

---

<div align="center">

**SecureAgent-SOC** — Autonomous Security with Verifiable Trust

*Built for the research community to advance safe, accountable AI in security operations.*

</div>
