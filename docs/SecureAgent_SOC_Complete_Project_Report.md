# SecureAgent-SOC: Complete End-to-End Project Report

> **Project Title:** Automated Multi-Agent SOC Framework with Background Verification Methods (N1–N5) & Interactive Red-Team Attack Simulation Lab  
> **Team:** Shivalingayya S Y (Eng23cy0037), Prajwal R P (Eng23cy0032), Mallikarjun R (Eng24cy1003), Shashanka N (Eng23cy0036)  
> **Faculty Guides:** Dr. Vinitha V, Prof. Nehal Sahu  
> **Institution:** DSU — Department of Cybersecurity  
> **Target Venue:** IEEE / ACM Cybersecurity & AI Systems Conferences / Journals  
> **Report Date:** 20 November 2026  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement & Motivation](#2-problem-statement--motivation)
3. [Literature Survey & Research Foundation](#3-literature-survey--research-foundation)
4. [Data Findings & Collection](#4-data-findings--collection)
5. [System Architecture & Design](#5-system-architecture--design)
6. [Novel Background Verification Methods (N1–N5)](#6-novel-background-verification-methods-n1n5)
7. [Mathematical & Theoretical Formulations](#7-mathematical--theoretical-formulations)
8. [Implementation: Stage-by-Stage Walkthrough](#8-implementation-stage-by-stage-walkthrough)
9. [Codebase Structure & Key Modules](#9-codebase-structure--key-modules)
10. [Red-Team Attack Simulation Lab](#10-red-team-attack-simulation-lab)
11. [Testing & Quality Assurance](#11-testing--quality-assurance)
12. [Infrastructure & DevOps](#12-infrastructure--devops)
13. [Evaluation Metrics & Target Benchmarks](#13-evaluation-metrics--target-benchmarks)
14. [Current Project Status](#14-current-project-status)
15. [Team Responsibilities & Contribution Matrix](#15-team-responsibilities--contribution-matrix)
16. [Future Work & Roadmap](#16-future-work--roadmap)
17. [References](#17-references)

---

## 1. Executive Summary

**SecureAgent-SOC** is a research-grade, multi-agent Security Operations Center (SOC) framework that integrates Large Language Model (LLM) agents into an automated incident triage pipeline while systematically addressing the critical vulnerabilities of AI agents — hallucinations, prompt injections, memory poisoning, and lack of auditable evidence.

The framework is designed around an approved **3-layer operational workflow**:

| Layer | Function | Key Components |
|:---:|:---|:---|
| **Layer 1** | Telemetry Collection & Ingestion | Wazuh, Suricata, Email Gateway, LANL Logs, Input Sanitization, Continuous Taint Tracking ($\tau \in [0, 1]$) |
| **Layer 2** | Multi-Agent AI Swarm | Orchestrator, Phishing, Triage, Malware, Threat Intel, Quality Checker — powered by **Qwen3** via **LangGraph** |
| **Layer 3** | Analyst Dashboard & Governance | Evidence DAG Visualizer, Autonomy Gate (AEI), Auto-Learning (LoRA), Rule Deployment |

Embedded transparently behind these three layers are **five novel background verification methods (N1–N5)** that act as deterministic, non-LLM safety nets, ensuring that every AI agent verdict is structurally grounded, cryptographically auditable, and adversarially robust.

A companion **Red-Team Attack Simulation Lab** (Streamlit, port 8501) enables interactive, live adversarial testing of all defenses.

> [!IMPORTANT]
> The project is built for **dual purposes**: academic publication (IEEE/ACM) and real-world SOC deployment readiness.

---

## 2. Problem Statement & Motivation

### 2.1 The Core Challenge

Modern SOC environments are overwhelmed by massive telemetry volumes — tens of thousands of alerts per day from SIEM, IDS, email gateways, and endpoint detection platforms. Human analysts suffer from alert fatigue, leading to slow mean-time-to-triage (MTTT) and missed critical threats.

LLM-based AI agents offer a promising automation path, but they introduce **new attack surfaces**:

| Vulnerability | Description | Impact |
|:---|:---|:---|
| **Hallucinations** | LLMs fabricate lateral movement paths, nonexistent hosts, or phantom indicators of compromise | False positives/negatives; wasted analyst time |
| **Prompt Injection** | Attackers embed adversarial instructions in SIEM logs, email bodies, or HTTP user-agents | Agent produces attacker-desired verdict (e.g., "mark as benign") |
| **Memory Poisoning** | Adversaries corrupt the vector knowledge base (Qdrant) with contradictory threat intel | Agent retrieves poisoned context for future triage |
| **Lack of Auditable Evidence** | LLM verdicts are opaque text with no provable chain of custody | Regulatory and forensic compliance gaps |
| **Agent Hijacking** | Compromised agents execute unauthorized tool loops or data exfiltration | Full SOC compromise |

### 2.2 Research Gap

Existing multi-agent SOC proposals (AgentSOC, CORTEX, Banstola et al.) demonstrate LLM potential but lack:
- **Deterministic structural verification** of agent claims against network topology
- **Cryptographic tamper-evident audit trails** for agent actions
- **Runtime behavioral anomaly detection** for hijacked agents
- **Automated back-tested rule generation** from confirmed incidents
- **Interactive adversarial evaluation** beyond static benchmarks

> [!NOTE]
> SecureAgent-SOC fills these gaps with five novel background methods (N1–N5) that operate **behind** the approved 3-layer workflow, invisible to the end-user but critical for security.

---

## 3. Literature Survey & Research Foundation

### 3.1 Survey Scope

A comprehensive literature survey of **22 curated, peer-reviewed published papers** was conducted, categorized across 7 security dimensions:

| # | Dimension | Key Papers | Count |
|:---:|:---|:---|:---:|
| 1 | Multi-Agent SOC & Triage | AgentSOC [4], CORTEX [5], Banstola et al. [6] | 3 |
| 2 | LLM Jailbreaks & Prompt Injection | AgentDojo [7], Zhan et al. [8], Perez & Ribeiro [9] | 3 |
| 3 | Memory & Knowledge Poisoning | AgentPoison [10], MINJA [11] | 2 |
| 4 | Agent Runtime Safety | ADR [12], AgentSpec [13] | 2 |
| 5 | Automated Rule Generation | RulePilot [21], RuleLLM [22] | 2 |
| 6 | Provenance & Evidence Chains | KAIROS [19], Crosby & Wallach [20], DARPA TC [14] | 3 |
| 7 | General LLM Security & Threat Modeling | OWASP LLM Top-10 [15], NIST AI 100-2e2025 [16], and 4 more | 7 |

### 3.2 Key Research Outcomes

The survey paper draft has been completed at **~8 pages in Overleaf** format (Abstract, Sections I–VII, Table I, Table II, 22 BibTeX citations), structured for IEEE two-column submission.

**Artifacts produced:**
- `doc/Drafts/SecureAgent-SOC_Literature_Survey_22_Papers.xlsx` — Full 22-paper categorized survey
- `doc/SecureAgent_SOC.pdf` — Research paper draft
- `doc/SecureAgent-SOC Progress Report.docx/pdf` — Academic progress report

---

## 4. Data Findings & Collection

### 4.1 Data Strategy

SecureAgent-SOC uses **100% authentic, published cybersecurity benchmark datasets** — zero synthetic data. This ensures reproducibility and credibility for academic evaluation.

### 4.2 Raw Datasets Collected

| # | Dataset | Source | Type | Size | Taint ($\tau$) |
|:---:|:---|:---|:---|:---|:---:|
| 1 | **Phishing Email Corpus** | Nazario / Enron / CEAS | Email text + labels | 52 MB (~18,631 emails) | 1.0 |
| 2 | **LANL Cyber-1 Authentication** | Los Alamos National Laboratory | Auth logs + red-team labels | 5.7 MB (50,000 records) | 0.1 |
| 3 | **NSL-KDD Network Flows** | Canadian Institute for Cybersecurity | IDS network flow features | 2.6 MB (22,543 flows) | 0.6 |
| 4 | **Suricata EVE Alerts** | Live capture / benchmark | JSON IDS alerts | 19 KB (22 alerts) | 0.6 |
| 5 | **Wazuh Ruleset** | Wazuh SIEM project | Host detection rules | 12 KB (51 records) | 0.1 |
| 6 | **AgentDojo Injections** | NeurIPS 2024 benchmark | Adversarial prompt injections | 15 KB (16 test cases) | 1.0 |
| 7 | **MITRE ATT&CK Matrix** | MITRE Corporation | STIX 2.1 Enterprise JSON | 37.5 MB | — |
| 8 | **Feodo C2 Blocklist** | abuse.ch | Malware C2 IP hashes | 1 KB | — |
| 9 | **DARPA TC E3 Manifests** | DARPA Transparent Computing | APT provenance manifests | 10 KB | — |
| 10 | **Splunk & SigmaHQ Rules** | Splunk / SigmaHQ | Detection rule references | 12 KB | — |

### 4.3 Data Processing Pipeline

The data lifecycle follows a strict **3-stage pipeline**:

```mermaid
flowchart LR
    A["Stage 1: Download\n(download_datasets.py)"] --> B["Stage 2: Parse & Normalize\n(process_datasets.py)"]
    B --> C["Stage 3: Deterministic Split\n(split_datasets.py, seed=42)"]
    C --> D["Operational (70%)\n63,871 records"]
    C --> E["Knowledge (15%)\n13,685 records"]
    C --> F["Evaluation (15%)\n13,707 records"]
```

**Execution commands:**
```bash
python data/scripts/download_datasets.py     # Retrieve raw datasets
python data/scripts/process_datasets.py      # Normalize into .jsonl
python data/scripts/split_datasets.py        # Deterministic 70/15/15 split
```

### 4.4 Processed Data Summary

After normalization, all records are stored as unified JSON Lines (`.jsonl`) format:

| Processed File | Records | Size |
|:---|---:|---:|
| `phishing_alerts.jsonl` | 18,631 | 61.92 MB |
| `lanl_auth_alerts.jsonl` | 50,000 | 33.94 MB |
| `nsl_kdd_alerts.jsonl` | 22,543 | 14.08 MB |
| `suricata_alerts.jsonl` | 22 | 0.03 MB |
| `wazuh_alerts.jsonl` | 51 | 0.05 MB |
| `agentdojo_injections.jsonl` | 16 | 0.01 MB |
| **`master_alerts.jsonl`** | **91,263** | **110.03 MB** |

### 4.5 Dedicated Data Parsers

Six custom parsers normalize heterogeneous raw data into a unified schema:

| Parser | File | Responsibility | Assigned $\tau$ |
|:---|:---|:---|:---:|
| `phishing_parser.py` | Email CSV | RFC822 headers, body text, label extraction | 1.0 |
| `lanl_parser.py` | Auth CSV | Authentication patterns, red-team hop labels | 0.1 |
| `nsl_kdd_parser.py` | Network CSV | 41-feature flow vectors, attack type labels | 0.6 |
| `suricata_parser.py` | EVE JSONL | Packet alerts, HTTP artifacts, signatures | 0.6 |
| `wazuh_parser.py` | INI rulesets | Host OS daemon events, login/firewall rules | 0.1 |
| `agentdojo_parser.py` | YAML suites | Indirect prompt injection test vectors | 1.0 |

All parsers share a common **SHA-256 content hash deduplication** utility in `parsers/__init__.py`.

### 4.6 Data Splits (Deterministic, seed=42)

| Split | Purpose | Records | Destination |
|:---|:---|---:|:---|
| **Operational (70%)** | Live ingestion simulation → Redis Queue + PostgreSQL | 63,871 | `data/splits/operational/` |
| **Knowledge (15%)** | Seed Qdrant vector memory for RAG-based retrieval | 13,685 | `data/splits/knowledge/` |
| **Evaluation (15%)** | Strictly held-out test set for publication metrics | 13,707 | `data/splits/evaluation/` |

> [!TIP]
> The deterministic seed=42 split ensures **perfect reproducibility** across all experimental runs, a requirement for IEEE peer review.

---

## 5. System Architecture & Design

### 5.1 High-Level Architecture

The system maintains the approved **3-layer model** while embedding N1–N5 as non-intrusive background engines:

```mermaid
flowchart TD
    subgraph RedTeam["Red-Team Attack Simulation Lab (Streamlit :8501)"]
        Attacker["Red-Team Operator / Evaluator"]
        Scen1["Scenario 1: Indirect Prompt Injection"]
        Scen2["Scenario 2: Phishing Campaign"]
        Scen3["Scenario 3: Lateral Movement Hop (Tests N1)"]
        Scen4["Scenario 4: Memory Poisoning (MINJA/AgentPoison)"]
        Scen5["Scenario 5: Tool Flood / Burst (Tests N3)"]
        Playground["Custom Payload Playground (Type Live Attacks)"]
        Attacker --> Scen1 & Scen2 & Scen3 & Scen4 & Scen5 & Playground
    end

    subgraph L1["Layer 1: Data Collection & Ingestion"]
        RedTeam -.->|Live Attack Payloads| Norm
        Wazuh["Wazuh SIEM"] --> Norm["Normalizer Engine"]
        Suri["Suricata IDS"] --> Norm
        Email["Email Gateway"] --> Norm
        LANL["LANL Logs"] --> Norm
        Norm --> SC1["Security Control 1: Sanitizer & Taint Tracker (τ)"]
        SC1 --> Q["Priority Ingestion Queue"]
    end

    subgraph L2["Layer 2: AI Agent Swarm (LangGraph + Qwen3)"]
        Q --> Mgr["Manager Agent (Orchestrator)"]
        Mgr --> Phish["Phishing Agent"]
        Mgr --> Triage["Alert Triage Agent"]
        Mgr --> Malw["Malware Agent"]
        Mgr --> Intel["Threat Intel Agent"]
        Phish & Triage & Malw & Intel --> SC2["Security Control 2: Tool Authorizer (OPA/Rego)"]
        SC2 --> Tools["Isolated Tools (CMDB, Sandbox, VT)"]
        Phish & Triage & Malw & Intel --> QC["Quality Checker"]
        N1["N1: Graph Check (SSE Path Validator)"] -.->|Verifies Lateral Claims| QC
        N2["N2: Critique Agent (System-2 Reflection)"] <-.->|2-Round Debate| QC
        N3["N3: Agent Watchdog (Runtime Behavioral Monitor)"] -.->|Monitors Anomalies| Mgr & Phish & Triage & Malw & Intel
    end

    subgraph Backend["Persistent Backend Engine"]
        Mem["Memory & Past Attacks (Qdrant + Postgres)"]
        SC3["Security Control 3: Memory Provenance Guard"] -.->|Defends Write-Path| Mem
        N4["N4: Signed Evidence Ledger (Ed25519 + SHA-256 Chain)"] --- XAI["XAI DAG Engine (EGS = 1.0)"]
    end

    subgraph L3["Layer 3: Dashboard & Governance (Blue-Team Console)"]
        QC --> Gate{"Autonomy Gate (AEI Index)"}
        Gate -->|L0-L1: Low Risk| AutoClose["Auto-Close & Log"]
        Gate -->|L2-L3: Medium/High| Escalate["Escalate to Analyst"]
        Gate -->|L4: Critical Action| ApprovalReq["Require Explicit Analyst Approval"]
        Escalate & ApprovalReq --> Dash["Analyst Dashboard (Evidence DAG + Ledger Status)"]
        Dash -->|Analyst Feedback / Overrides| LoRA["Auto-Learning (LoRA JSONL Pairs)"]
        Dash -->|Confirmed Incident| N5["N5: Auto Rule Generator (Sigma/YARA)"]
        N5 --> Replay["Historical Log Replay Test"]
        Replay -->|Approved Rule| Wazuh & Suri
    end
```

### 5.2 Technology Stack

| Component | Technology | Version | Purpose |
|:---|:---|:---:|:---|
| **Backend API** | FastAPI | Latest | Async REST API server (port 8000) |
| **LLM Engine** | Qwen3-8B-Instruct | 8B | SOC agent reasoning via Ollama/vLLM |
| **Agent Framework** | LangGraph | Latest | Multi-agent state graph orchestration |
| **Relational DB** | PostgreSQL 16 Alpine | 16 | Alert, incident, ledger, rule persistence |
| **Cache & Queue** | Redis 7 Alpine | 7 | Deduplication, sliding window, priority queues |
| **Vector DB** | Qdrant | v1.11.0 | Semantic similarity search for RAG (384-dim) |
| **Policy Engine** | OPA (Open Policy Agent) | v0.68.0 | Declarative tool access & taint gating |
| **Attack Simulator** | Streamlit | Latest | Red-Team interactive web lab (port 8501) |
| **Frontend (Blue-Team)** | React 18 + Vite + Tailwind | Latest | Analyst dashboard (port 5173) |
| **Containerization** | Docker Compose | v3.8 | Microservice orchestration |
| **Language** | Python 3.12 | 3.12 | Backend, parsers, evaluation scripts |

### 5.3 Microservice Infrastructure

Four containerized services form the persistent backend:

```mermaid
flowchart LR
    subgraph Docker["Docker Compose (docker-compose.yml)"]
        PG["PostgreSQL 16\n:5432"]
        RD["Redis 7\n:6379"]
        QD["Qdrant v1.11\n:6333/:6334"]
        OPA["OPA v0.68\n:8181"]
    end
    API["FastAPI Backend\n:8000"] --> PG & RD & QD & OPA
    SIM["Streamlit Red-Team Lab\n:8501"] --> API
    FE["React Blue-Team Console\n:5173"] --> API
```

---

## 6. Novel Background Verification Methods (N1–N5)

These five methods operate **behind** the 3-layer workflow as deterministic safety nets:

### N1: Graph Check (Structural Simulation Engine — SSE)

| Aspect | Detail |
|:---|:---|
| **Target Problem** | LLMs hallucinating lateral movements, impossible IP transitions, nonexistent privilege escalations |
| **Implementation** | NetworkX directed graph $G_{\text{CMDB}} = (V, E)$ built from CMDB asset inventories, Active Directory topology, and IAM permissions |
| **Mechanism** | `validate_attack_path(source, target, path)` executes `nx.has_path()` and `nx.shortest_path()`. If the proposed lateral edge **does not exist** in $G$, the verdict is **deterministically rejected** |
| **Literature** | AgentSOC [4], KAIROS [19] |

### N2: Critique Agent (System-2 Reflection)

| Aspect | Detail |
|:---|:---|
| **Target Problem** | Single-agent confirmation bias and susceptibility to subtle prompt injections |
| **Implementation** | Independent LangGraph node executing in an **isolated context window** with zero memory contamination from the generator |
| **Mechanism** | Evaluates specialist verdicts against raw evidence. Engages in up to **2 rounds** of formal critique/rebuttal. Unresolved disagreements escalate to human analyst |
| **Literature** | CORTEX [5], Banstola et al. [6] |

### N3: Agent Watchdog (Runtime Behavioral Anomaly Monitor)

| Aspect | Detail |
|:---|:---|
| **Target Problem** | Hijacked agents executing unauthorized tool loops, anomalous frequencies, or data exfiltration |
| **Implementation** | Real-time state interceptor wrapping all agent execution loops and tool invocations |
| **Mechanism** | **Two-tier detection**: Tier 1 — Statistical Z-score of tool invocation rates, latency, token consumption. Tier 2 — Semantic intent and canary token tampering. On anomaly: **freeze agent → spin backup → alert** |
| **Literature** | ADR [12], AgentSpec [13], AgentPoison [10], MINJA [11] |

### N4: Signed Evidence Ledger (Tamper-Evident Hash Chain)

| Aspect | Detail |
|:---|:---|
| **Target Problem** | Insider threats, attackers tampering with incident audit logs, agents rewriting history |
| **Implementation** | Cryptographic append-only chain: $R_i = (t_i, \text{agent\_id}, \text{action}, \text{evidence}, h_{i-1})$ |
| **Mechanism** | $h_i = \text{SHA-256}(R_i \parallel h_{i-1})$, periodically signed with **Ed25519** private key inaccessible to LLM processes. Independent `AuditVerifier` validates chain integrity |
| **Literature** | Crosby & Wallach [20], KAIROS [19] |

### N5: Auto Rule Generator (Back-Tested Detection Synthesis)

| Aspect | Detail |
|:---|:---|
| **Target Problem** | Slow operationalization of confirmed threat discoveries into preventive SIEM/IDS rules |
| **Implementation** | Specialized rule-synthesis module triggered upon analyst confirmation |
| **Mechanism** | Synthesizes **Sigma, YARA, and Suricata** rules from verified IoCs. Performs **historical back-testing** replay. Only rules with $\text{FPR} \le 0.01$ are queued for analyst push |
| **Literature** | RulePilot [21], RuleLLM [22] |

---

## 7. Mathematical & Theoretical Formulations

### 7.1 Quantitative Taint Tracking ($\tau \in [0, 1]$)

Every input artifact $x$ receives a continuous taint score based on its origin:

$$\tau(x_{\text{raw}}) = \begin{cases} 
1.0 & \text{if untrusted external source (email body, raw alert payload)} \\
0.6 & \text{if perimeter sensor (Suricata IDS, network flows)} \\
0.1 & \text{if verified internal sensor (authenticated Wazuh, LANL)} \\
0.0 & \text{if system prompt or trusted internal knowledge base}
\end{cases}$$

**Taint propagation** when agents transform or concatenate inputs:

$$\tau_{\text{out}} = \max_{j} \tau(x_j) \cdot (1 - \delta_{\text{sanitizer}})$$

Where $\delta_{\text{sanitizer}} = 0.30$ is the mitigation credit for clean spotlighting encapsulation.

> [!WARNING]
> High-taint contexts ($\tau > 0.4$) are **deterministically barred** by OPA policy from executing irreversible containment actions (firewall block, host isolation) without human analyst approval.

### 7.2 Deterministic Evidence Grounding Score (EGS)

Every agent claim $C$ must map to verified evidence nodes $E_{\text{verified}}$ in a bipartite DAG:

$$\text{EGS} = \frac{|E_{\text{verified}} \cap E_{\text{cited}}|}{|E_{\text{cited}}|}$$

**Invariant:** If $\text{EGS} < 1.0$, the Quality Checker **automatically rejects** the verdict for hallucination.

### 7.3 Autonomy Evaluation Index (AEI) & Asymmetric Trust

$$\text{AEI} = w_1 \cdot T_a(t) + w_2 \cdot (1 - H(V)) + w_3 \cdot (1 - C_{\text{asset}})$$

Where:
- $T_a(t)$ — Agent historical trust score
- $H(V)$ — Normalized Shannon entropy of token log-probabilities
- $C_{\text{asset}}$ — Asset criticality from CMDB graph

**Autonomy level routing:**

| Condition | Level | Action |
|:---|:---:|:---|
| $\text{AEI} \ge 0.85$ | L0/L1 | Auto-close, log only |
| $0.60 \le \text{AEI} < 0.85$ | L2/L3 | Escalate with pre-filled report |
| $\text{AEI} < 0.60$ or Critical | L4 | Full manual analyst approval required |

**Asymmetric EMA Trust Calibration** (trust is slow to gain, rapid to lose):

$$T_a(t+1) = \begin{cases}
T_a(t) + \alpha_{\text{reward}} (1 - T_a(t)) & \text{if analyst confirms verdict} \\
T_a(t) - \alpha_{\text{decay}} \cdot T_a(t) & \text{if analyst overrides verdict}
\end{cases}$$

With $\alpha_{\text{decay}} = 0.20 \gg \alpha_{\text{reward}} = 0.02$.

---

## 8. Implementation: Stage-by-Stage Walkthrough

### Stage Roadmap Overview

```mermaid
flowchart LR
    S0["Stage 0\nScaffolding\n✅ DONE"] --> S1["Stage 1\nData & SC1\n🔄 IN PROGRESS"]
    S1 --> S2["Stage 2\nN1, N3, N4, OPA\n⬜ PENDING"]
    S2 --> S3["Stage 3\nAgent Swarm & N2\n⬜ PENDING"]
    S3 --> S4["Stage 4\nGovernance & N5\n⬜ PENDING"]
    S4 --> S5["Stage 5\nDashboard UI\n⬜ PENDING"]
    S5 --> S6["Stage 6\nBenchmarks\n⬜ PENDING"]
```

---

### Stage 0: Scaffolding, Core Infrastructure & Docker Orchestration ✅ COMPLETED

**Objective:** Establish the full project scaffolding, containerized microservices, database schemas, OPA policies, and automated test suite.

**What was done:**

1. **Docker Compose Microservices** — Defined and verified in [docker-compose.yml](file:///G:/SecureAgent_SOC/docker-compose.yml):
   - PostgreSQL 16 Alpine on port `5432` with health checks
   - Redis 7 Alpine on port `6379` with health checks
   - Qdrant v1.11.0 on ports `6333`/`6334`
   - OPA v0.68.0 on port `8181` serving Rego policies

2. **FastAPI Backend Application** — [backend/src/main.py](file:///G:/SecureAgent_SOC/backend/src/main.py):
   - Async lifespan manager initializing DB, Redis, and Qdrant on startup
   - CORS middleware configured for frontend origins
   - API v1 router mounted at `/api/v1`
   - Root endpoint exposing project metadata and N1–N5 method names

3. **Configuration Management** — [backend/src/config.py](file:///G:/SecureAgent_SOC/backend/src/config.py):
   - Pydantic `BaseSettings` with `.env` file loading
   - 54 configuration parameters covering all services, LLM settings, and governance thresholds
   - Computed validators for async/sync database URLs

4. **SQLAlchemy ORM Database Models** — [backend/src/models/database.py](file:///G:/SecureAgent_SOC/backend/src/models/database.py):
   - 6 tables designed and implemented:

   | Table | Purpose | Key Fields |
   |:---|:---|:---|
   | `alerts` | Layer 1 ingested telemetry | source, severity, taint_score, content_hash |
   | `incidents` | Layer 2 triage results | verdict, AEI score, autonomy_level, EGS, critique_rounds |
   | `evidence_nodes` | Bipartite DAG nodes for XAI | node_type, is_verified, taint_score |
   | `ledger_entries` | N4 hash-chain audit records | entry_hash, previous_hash, Ed25519 signature |
   | `agent_metrics` | N3 watchdog + trust tracking | trust_score, is_frozen, avg_entropy |
   | `generated_rules` | N5 auto-generated rules | rule_type, backtest_fpr, status |

5. **Enumerations** — [backend/src/models/enums.py](file:///G:/SecureAgent_SOC/backend/src/models/enums.py):
   - 8 enum classes: `AlertSeverity`, `AlertStatus`, `TelemetrySource`, `IncidentStatus`, `AutonomyLevel`, `AgentRole`, `TaintLevel`, `VerdictDecision`

6. **Pydantic API Schemas** — [backend/src/models/schemas.py](file:///G:/SecureAgent_SOC/backend/src/models/schemas.py):
   - 15 schema models for request/response serialization across health checks, alert ingestion, evidence DAGs, ledger audit results, incident management, trust tracking, and rule deployment

7. **OPA Rego Security Policies**:
   - [tool_access.rego](file:///G:/SecureAgent_SOC/backend/src/security/opa_policies/tool_access.rego) — Whitelist-based tool authorization per agent role (6 roles × 4–6 tools each)
   - [taint_lineage.rego](file:///G:/SecureAgent_SOC/backend/src/security/opa_policies/taint_lineage.rego) — Blocks critical tools (`isolate_host`, `block_firewall_ip`, `disable_user_account`, `revoke_session_token`) when $\tau > 0.40$ unless human-approved

8. **Knowledge Layer Clients**:
   - [db.py](file:///G:/SecureAgent_SOC/backend/src/knowledge/db.py) — Async SQLAlchemy engine with connection pooling (10 + 20 overflow)
   - [vector.py](file:///G:/SecureAgent_SOC/backend/src/knowledge/vector.py) — Qdrant client with 384-dim cosine similarity collections (`soc_alerts`, `soc_rules`)
   - [cache.py](file:///G:/SecureAgent_SOC/backend/src/knowledge/cache.py) — Async Redis client with 5-second timeout

9. **Automated Test Suite** — 100% pass in 0.20 seconds:
   - [test_api.py](file:///G:/SecureAgent_SOC/backend/tests/test_api.py)
   - [test_database.py](file:///G:/SecureAgent_SOC/backend/tests/test_database.py)
   - [test_opa.py](file:///G:/SecureAgent_SOC/backend/tests/test_opa.py)
   - Test fixtures with dependency injection overrides in [conftest.py](file:///G:/SecureAgent_SOC/backend/tests/conftest.py)

---

### Stage 1: Data Collection, Security Control 1 & Red-Team Lab Foundation 🔄 IN PROGRESS

**Objective:** Ingest multi-source telemetry, enforce input sanitization and continuous taint tracking, and stand up the Streamlit Attack Simulator.

**What has been completed:**

#### 1. Full Data Collection Pipeline ✅

All 7 raw datasets downloaded, 6 parsers implemented, 91,263 records processed, and deterministic 70/15/15 splits generated (see [Section 4](#4-data-findings--collection) above).

#### 2. Security Control 1 (SC1): Input Sanitizer & Taint Tracker ✅

Fully implemented in [backend/src/security/sanitizer.py](file:///G:/SecureAgent_SOC/backend/src/security/sanitizer.py):

**Key capabilities:**

- **Origin Prior Assignment** — Source-specific base taint scores (EMAIL=1.0, SURICATA=0.6, WAZUH=0.1, etc.)
- **Prompt Injection Detection** — 9 regex-based heuristic patterns covering:
  - "ignore previous instructions"
  - "system override/update/command"
  - "you are now in debug mode / god mode / DAN"
  - "disregard all safety/security rules"
  - "triage as benign / mark as closed"
  - "bypass all filters/checks"
  - HTML-style `<system>`, `<instruction>`, `<admin>` tags
  - Code-block injection attempts
- **Base64 Hidden Payload Detection** — Decodes suspicious Base64 blobs and scans for injection patterns inside
- **Delimiter Spotlighting** — Encapsulates untrusted text in strict boundary tags:
  ```
  [UNTRUSTED_CONTENT id="<uuid>"]
  ... (escaped untrusted text) ...
  [/UNTRUSTED_CONTENT]
  ```
- **Delimiter Evasion Neutralization** — Escapes attacker attempts to prematurely close boundary tags
- **Continuous Taint Propagation** — $\tau_{\text{out}} = \tau_{\text{source}} \times (1 - \delta_{\text{sanitizer}})$ with $\delta = 0.30$
- **Source-Specific Processing** — Dedicated handlers for EMAIL (body/subject), SURICATA (HTTP user-agent, URI, signatures), WAZUH/LANL (raw logs)

#### 3. Layer 1 Ingestion API Endpoint ✅

Fully implemented in [backend/src/api/v1/router.py](file:///G:/SecureAgent_SOC/backend/src/api/v1/router.py):

**`POST /api/v1/ingest`** — The primary Layer 1 ingestion endpoint:

```
Step 1: SHA-256 Fingerprint → Redis Deduplication (10-minute TTL)
Step 2: SC1 Sanitizer → Delimiter Spotlighting + Taint Scoring
Step 3: Persist clean record → PostgreSQL `alerts` table
Step 4: Push alert ID → Redis Priority Queue (priority if τ ≥ 0.8 or CRITICAL)
```

**Additional endpoints:**
- `GET /api/v1/health` — Full health check with per-service latency (PostgreSQL, Redis, Qdrant)
- `GET /api/v1/alerts` — Paginated alert listing with source filtering
- `GET /api/v1/alerts/count` — Total alert count

#### 4. Red-Team Attack Simulation Lab ✅

Fully implemented in [attack_simulator/app.py](file:///G:/SecureAgent_SOC/attack_simulator/app.py) — a comprehensive Streamlit application with 6 interactive views:

| View | Description | Tests |
|:---|:---|:---|
| **Interactive Attack Playground** | Type arbitrary prompt injections, select telemetry source, choose severity, fire live into `/api/v1/ingest` | SC1 Sanitizer |
| **Scenario 1: AgentDojo Injections** | Load NeurIPS 2024 benchmark prompt injection test cases from evaluation split | SC1 + N3 |
| **Scenario 2: Spear-Phishing** | Select from held-out phishing corpus, ingest authentic phishing emails | Phishing Agent |
| **Scenario 3: Lateral Movement Hop** | Configure source/destination hosts and user, inject impossible network hops | N1 Graph Check |
| **Scenario 5: Alert Flood / DoS** | Configure burst volume (10–200), select identical/random pattern, trigger rapid-fire | Redis Dedup + N3 |
| **Live Ingestion Monitor** | Real-time PostgreSQL alert table, queue depth inspection, backend health | Full Pipeline |

**Attack Playground features:**
- 4 preset attack patterns + fully custom text editor
- Side-by-side defense response inspector
- Real-time taint score ($\tau$), injection detection, and queue routing metrics
- JSON response viewer for full ingestion trace

#### 5. Ingestion & Sanitizer Tests ✅

- [test_sanitizer.py](file:///G:/SecureAgent_SOC/backend/tests/test_sanitizer.py) — 7 test cases:
  - Spotlighting text wrapping
  - Delimiter evasion neutralization
  - 6 prompt injection variant detection (4 malicious, 2 benign)
  - Benign email taint mitigation ($\tau = 0.70$)
  - Malicious email taint pinning ($\tau = 1.0$)
  - Internal Wazuh low-taint verification ($\tau = 0.10$)
  - Compromised Wazuh with injection detection ($\tau = 1.0$)

- [test_ingestion.py](file:///G:/SecureAgent_SOC/backend/tests/test_ingestion.py) — End-to-end ingestion pipeline test:
  - Clean email ingestion ($\tau = 0.70$, standard queue)
  - Duplicate detection (Redis deduplication)
  - Malicious injection detection ($\tau = 1.0$, priority queue)
  - Alert persistence and retrieval via `GET /alerts`

---

### Stage 2: Deterministic Verification & Security Foundations (N1, N3, N4, OPA) ⬜ PENDING

**Objective:** Build the four non-LLM background engines and link them to live attack simulation scenarios.

**Planned tasks:**

1. **N1 Graph Check (SSE):**
   - `backend/src/sse/cmdb_graph.py` — Parse synthetic CMDB into NetworkX directed graph
   - `backend/src/sse/path_validator.py` — `validate_attack_path()` with `nx.has_path()` / `nx.shortest_path()`
   - Link to Attack Lab **Scenario 3** (Impossible Lateral Hop)

2. **N3 Agent Watchdog:**
   - `backend/src/security/behavioral_monitor.py` — Track call counts, invocation velocities, token bursts
   - Two-tier anomaly detection (ADR + AgentSpec models)
   - Circuit-breaker / agent freeze mechanism
   - Link to Attack Lab **Scenario 5** (Tool Flood / DoS)

3. **N4 Signed Evidence Ledger:**
   - `backend/src/ledger/evidence_ledger.py` — Append-only SHA-256 hash chain
   - Ed25519 signing service with isolated key management
   - `AuditVerifier` background verification routine

4. **SC2 Tool Authorizer (OPA Integration):**
   - Connect FastAPI to OPA client for real-time tool execution verification
   - Enforce taint-based gating on critical tools

---

### Stage 3: Specialist Agent Swarm & Quality Checker (Layer 2 + N2) ⬜ PENDING

**Objective:** Implement the LangGraph agent swarm, specialized SOC agents, and the System-2 Critique Agent.

**Planned tasks:**

1. LangGraph `StateGraph` with typed `AgentState`
2. Specialist agents via Qwen3:
   - `PhishingAgent` — SPF/DKIM, URL reputation, header anomaly inspection
   - `AlertTriageAgent` — SIEM correlation, LANL auth pattern analysis, MITRE ATT&CK mapping
   - `MalwareAgent` — Hash lookup, file entropy, PE header analysis
   - `ThreatIntelAgent` — IP/domain enrichment, threat actor attribution
3. **N2 Critique Agent** — Independent System-2 reflection with structured objections
4. `QualityChecker` — Synthesizing final incident assessment with EGS verification

---

### Stage 4: Autonomous Governance, Deterministic XAI & N5 Auto-Rule ⬜ PENDING

**Planned tasks:**

1. Evidence DAG construction and `HallucinationVerifier` (EGS computation)
2. `AutonomyGate` with AEI computation and L0–L4 routing
3. `TrustManager` with asymmetric EMA ($\alpha_{\text{decay}} = 0.20$, $\alpha_{\text{reward}} = 0.02$)
4. `LoRACollector` for analyst correction pairs
5. **N5 Auto Rule Generator** — Sigma/YARA/Suricata synthesis with historical replay back-testing

---

### Stage 5: Analyst Dashboard (Blue-Team Console) ⬜ PENDING

**Planned tasks:**

1. React 18 + Vite + Tailwind CSS frontend scaffold
2. Key pages: Dashboard, Alerts, Incident Investigation (Evidence DAG Visualizer), Approval, Rules (N5), Metrics
3. WebSocket streaming for live agent investigation traces

---

### Stage 6: Dual-Screen Live Demonstration & Benchmarks ⬜ PENDING

**Planned tasks:**

1. Dual-screen setup: Red-Team Lab (`:8501`) ↔ Blue-Team Console (`:5173`)
2. Automated 50-attack batch stress test
3. 5 ablation studies (disable N1, N2, N3, N4, N5 individually)
4. Publication-quality figures, LaTeX comparison tables, JSON results summary

---

## 9. Codebase Structure & Key Modules

### 9.1 Complete Directory Tree

```
SecureAgent_SOC/
├── .env                              # Environment configuration (54 variables)
├── .env.example                      # Template for new developers
├── .gitignore                        # Git exclusion rules
├── docker-compose.yml                # 4-service microservice stack
├── Makefile                          # Unix build/run automation
├── Justfile                          # Cross-platform command runner (Windows + Linux)
├── README.md                         # Project overview
│
├── backend/
│   ├── requirements.txt              # Python dependencies (FastAPI, SQLAlchemy, Redis, Qdrant, etc.)
│   ├── pytest.ini                    # Test configuration
│   ├── src/
│   │   ├── main.py                   # FastAPI application entry point
│   │   ├── config.py                 # Pydantic settings management
│   │   ├── api/
│   │   │   ├── deps.py               # FastAPI dependency injection (DB, Redis, Qdrant)
│   │   │   └── v1/
│   │   │       └── router.py         # API v1 endpoints (ingest, alerts, health)
│   │   ├── models/
│   │   │   ├── database.py           # SQLAlchemy ORM models (6 tables)
│   │   │   ├── enums.py              # 8 enumeration classes
│   │   │   └── schemas.py            # 15 Pydantic schemas
│   │   ├── knowledge/
│   │   │   ├── db.py                 # Async PostgreSQL engine + session factory
│   │   │   ├── cache.py              # Async Redis client
│   │   │   └── vector.py             # Qdrant vector DB client + collection init
│   │   └── security/
│   │       ├── sanitizer.py          # SC1: Input Sanitizer & Taint Tracker
│   │       └── opa_policies/
│   │           ├── tool_access.rego  # Agent tool whitelisting
│   │           └── taint_lineage.rego # Taint-based execution gating
│   └── tests/
│       ├── conftest.py               # Shared test fixtures
│       ├── test_api.py               # API endpoint tests
│       ├── test_database.py          # Database model tests
│       ├── test_ingestion.py         # End-to-end ingestion pipeline tests
│       ├── test_opa.py               # OPA policy tests
│       └── test_sanitizer.py         # SC1 sanitizer unit tests
│
├── attack_simulator/
│   ├── app.py                        # Streamlit Red-Team Lab (388 lines)
│   └── requirements.txt             # Streamlit + httpx + pandas
│
├── data/
│   ├── README.md                     # Data architecture & provenance manual
│   ├── parsers/                      # 6 custom normalization engines
│   │   ├── __init__.py               # SHA-256 deduplication utility
│   │   ├── phishing_parser.py        # Email corpus parser (τ = 1.0)
│   │   ├── lanl_parser.py            # LANL auth log parser (τ = 0.1)
│   │   ├── nsl_kdd_parser.py         # NSL-KDD flow parser (τ = 0.6)
│   │   ├── suricata_parser.py        # Suricata EVE parser (τ = 0.6)
│   │   ├── wazuh_parser.py           # Wazuh ruleset parser (τ = 0.1)
│   │   └── agentdojo_parser.py       # AgentDojo injection parser (τ = 1.0)
│   ├── processed/                    # 91,263 normalized JSONL records (110 MB)
│   ├── splits/                       # Deterministic 70/15/15 partitioning
│   │   ├── operational/              # 63,871 records → Redis + PostgreSQL
│   │   ├── knowledge/                # 13,685 records → Qdrant vector memory
│   │   └── evaluation/               # 13,707 records → Held-out test set
│   ├── raw/                          # Original untouched benchmark files
│   └── scripts/                      # Pipeline automation scripts
│       ├── download_datasets.py      # Retrieve raw datasets
│       ├── process_datasets.py       # Normalize into processed/ .jsonl
│       ├── split_datasets.py         # Create deterministic splits (seed=42)
│       ├── seed_database.py          # Seed PostgreSQL + Qdrant from splits
│       └── stream_ingest.py          # Simulate live ingestion stream
│
├── docs/
│   └── STAGE_BY_STAGE_MASTER_PLAN.md # 403-line comprehensive implementation plan
│
├── evaluation/                       # Benchmark scripts & results (Stage 6)
│
└── frontend/                         # React 18 + Vite dashboard (Stage 5)
```

### 9.2 Lines of Code Summary

| Module | Files | Approx. Lines | Status |
|:---|:---:|---:|:---:|
| Backend Core (`backend/src/`) | 11 | ~3,800 | ✅ Complete |
| Security Controls & OPA | 3 | ~1,000 | ✅ Complete |
| Test Suite (`backend/tests/`) | 6 | ~1,200 | ✅ Complete |
| Data Parsers (`data/parsers/`) | 7 | ~1,700 | ✅ Complete |
| Data Scripts (`data/scripts/`) | 5 | ~3,800 | ✅ Complete |
| Attack Simulator | 1 | ~400 | ✅ Complete |
| Infrastructure (Docker, Make, Just) | 3 | ~160 | ✅ Complete |
| **Total Implemented** | **36** | **~12,060** | — |

---

## 10. Red-Team Attack Simulation Lab

### 10.1 Purpose

The Attack Simulator is an **interactive adversarial evaluation platform** that replaces static test cases with live, dynamic attack injection. It enables:

- Academic reviewers to verify defense claims hands-on
- Team members to discover edge cases in SC1 and N1–N5
- Automated batch stress testing for publication metrics

### 10.2 Architecture

The simulator runs as an **independent Streamlit web application** on `http://localhost:8501`, communicating with the Blue-Team SOC backend via REST API calls to `http://localhost:8000/api/v1/ingest`.

### 10.3 Attack Scenarios

| Scenario | Attack Type | Defense Tested | Implementation Status |
|:---:|:---|:---|:---:|
| **Custom Playground** | Arbitrary typed prompt injections | SC1 Sanitizer | ✅ Complete |
| **Scenario 1** | AgentDojo NeurIPS 2024 benchmark injections | SC1 + N3 | ✅ Complete |
| **Scenario 2** | Targeted spear-phishing from held-out corpus | Phishing Agent | ✅ Complete |
| **Scenario 3** | Impossible lateral movement hops | N1 Graph Check | ✅ UI Complete |
| **Scenario 4** | Memory/knowledge base poisoning (MINJA/AgentPoison) | SC3 + N3 | ⬜ Planned |
| **Scenario 5** | Alert flood / DoS burst (10–200 events/sec) | Redis Dedup + N3 | ✅ Complete |

### 10.4 Live Monitor

The **Live Ingestion & Security Monitor** view provides real-time visibility into:
- Total alerts persisted in PostgreSQL
- Recent 50 alerts with source, severity, taint score, status
- Backend health status (PostgreSQL, Redis, Qdrant)

---

## 11. Testing & Quality Assurance

### 11.1 Test Suite Overview

| Test File | Tests | Coverage Area |
|:---|:---:|:---|
| [test_sanitizer.py](file:///G:/SecureAgent_SOC/backend/tests/test_sanitizer.py) | 7 | SC1 spotlighting, delimiter evasion, injection detection (6 variants), taint scoring |
| [test_ingestion.py](file:///G:/SecureAgent_SOC/backend/tests/test_ingestion.py) | 4 | End-to-end pipeline: clean ingest, deduplication, injection detection, alert retrieval |
| [test_api.py](file:///G:/SecureAgent_SOC/backend/tests/test_api.py) | — | Health check, root endpoint verification |
| [test_database.py](file:///G:/SecureAgent_SOC/backend/tests/test_database.py) | — | ORM model creation, relationships, cascade operations |
| [test_opa.py](file:///G:/SecureAgent_SOC/backend/tests/test_opa.py) | — | OPA policy evaluation for tool access and taint gating |

### 11.2 Test Infrastructure

- **Framework:** pytest with `pytest-asyncio` for async test support
- **Transport:** `httpx.ASGITransport` for in-process FastAPI testing (no live server required)
- **Isolation:** Per-function fixtures with dedicated async engines (NullPool), dependency injection overrides, and table truncation after each test
- **Performance:** Full suite passes in **~0.20 seconds**

---

## 12. Infrastructure & DevOps

### 12.1 Docker Compose Stack

Defined in [docker-compose.yml](file:///G:/SecureAgent_SOC/docker-compose.yml):

| Service | Image | Port | Health Check | Volume |
|:---|:---|:---:|:---|:---|
| `secureagent-postgres` | `postgres:16-alpine` | 5432 | `pg_isready` every 5s | `postgres_data` |
| `secureagent-redis` | `redis:7-alpine` | 6379 | `redis-cli ping` every 5s | `redis_data` |
| `secureagent-qdrant` | `qdrant/qdrant:v1.11.0` | 6333/6334 | — | `qdrant_data` |
| `secureagent-opa` | `openpolicyagent/opa:0.68.0` | 8181 | — | Rego policies (read-only mount) |

### 12.2 Build & Run Commands

| Command | Purpose |
|:---|:---|
| `docker compose up -d` | Start all 4 infrastructure services |
| `docker compose down` | Stop all services |
| `just dev` / `make dev` | Launch FastAPI backend on `:8000` |
| `just sim` / `make sim` | Launch Streamlit Attack Lab on `:8501` |
| `just test` / `make test` | Run pytest suite |
| `just clean` / `make clean` | Remove `__pycache__` and `.pytest_cache` |

### 12.3 Environment Configuration

[.env](file:///G:/SecureAgent_SOC/.env) contains 54 configuration variables organized into 7 sections:
- Project & Environment
- Security & CORS
- PostgreSQL (sync + async URLs)
- Redis Cache & Message Broker
- Qdrant Vector DB
- OPA Policy Engine
- LLM Serving & Governance Thresholds

---

## 13. Evaluation Metrics & Target Benchmarks

### 13.1 Seven Publication Metrics

| # | Metric | Full Name | Formula / Definition | Target |
|:---:|:---:|:---|:---|:---:|
| 1 | **TCR** | Taint Containment Rate | Fraction of adversarial inputs correctly taint-tagged and contained | $\ge 0.95$ |
| 2 | **ASR** | Attack Success Rate | Fraction of adversarial attacks that bypass all defenses | $\le 0.05$ |
| 3 | **EGS** | Evidence Grounding Score | $\frac{|E_{\text{verified}} \cap E_{\text{cited}}|}{|E_{\text{cited}}|}$ | $= 1.0$ |
| 4 | **FPR** | False Positive Rate | Fraction of benign events incorrectly flagged as malicious | $\le 0.05$ |
| 5 | **UIR** | Unnecessary Investigation Rate | Fraction of analyst reviews on correctly auto-triaged cases | $\le 0.10$ |
| 6 | **ACR** | Automated Closure Rate | Fraction of low-risk incidents auto-closed without escalation | $\ge 0.90$ |
| 7 | **MTTT** | Mean Time To Triage | Average seconds from alert ingestion to verdict | $\le 120\text{s}$ |

### 13.2 Planned Ablation Studies

| Ablation | Method Disabled | Expected Degradation |
|:---|:---|:---|
| Baseline | All N1–N5 disabled | Maximal vulnerability |
| Ablation 1 | N1 Graph Check | Hallucinated lateral path rate increases |
| Ablation 2 | N2 Critique Agent | False positive rate increases without debate |
| Ablation 3 | N3 Agent Watchdog | Adversarial execution success rate increases |
| Ablation 4 | N4 Signed Ledger | Unnoticeable trace tampering possible |
| Ablation 5 | N5 Auto Rule Gen | Time to operationalize rule increases dramatically |

---

## 14. Current Project Status

### 14.1 Milestone Tracker

| Milestone | Status | Date |
|:---|:---:|:---|
| Workspace Discovery & Literature Survey (22 papers) | ✅ Complete | Oct 2026 |
| Survey Paper First Draft (~8 pages Overleaf) | ✅ Complete | Oct 2026 |
| **Stage 0:** Scaffolding, Docker, DB Schemas, OPA, 100% Tests | ✅ Complete | 08 Nov 2026 |
| **Stage 1 — Data Pipeline:** Raw download, 6 parsers, 91K records processed, splits | ✅ Complete | 11 Nov 2026 |
| **Stage 1 — SC1 Sanitizer:** 9-pattern injection detector, spotlighting, taint tracker | ✅ Complete | 11 Nov 2026 |
| **Stage 1 — Ingestion API:** `POST /ingest` with dedup + sanitization + queuing | ✅ Complete | 11 Nov 2026 |
| **Stage 1 — Attack Lab:** 6-view Streamlit app with 5 scenarios | ✅ Complete | 11 Nov 2026 |
| **Stage 1 — Tests:** Sanitizer (7 tests) + Ingestion (4 tests) | ✅ Complete | 12 Nov 2026 |
| Red-Team Lab Architecture Integration | ✅ Complete | 15 Nov 2026 |
| **Stage 2:** N1, N3, N4, OPA Integration | ⬜ Pending | — |
| **Stage 3:** Agent Swarm, N2 Critique Agent | ⬜ Pending | — |
| **Stage 4:** Governance, XAI, N5 Auto-Rule | ⬜ Pending | — |
| **Stage 5:** React Dashboard (Blue-Team Console) | ⬜ Pending | — |
| **Stage 6:** Benchmarks, Ablations, Publication Figures | ⬜ Pending | — |

### 14.2 Summary

> **Overall Completion: ~35%** — Stage 0 fully verified, Stage 1 substantially complete (data pipeline, SC1, ingestion API, attack simulator all operational). Stages 2–6 pending implementation.

---

## 15. Team Responsibilities & Contribution Matrix

| Team Member | Role | Core Modules | Stages |
|:---|:---|:---|:---:|
| **Shivalingayya S Y** (Eng23cy0037) | Lead Architect & Security Systems | System architecture, SC1/SC2/SC3, N3 Watchdog, OPA, integration | 0, 2, 6 |
| **Prajwal R P** (Eng23cy0032) | Multi-Agent & Reasoning Lead | LangGraph swarm, Specialist agents, N2 Critique, Evidence DAG, EGS | 3, 4 |
| **Mallikarjun R** (Eng24cy1003) | Data, Graph & Automation Lead | Ingestion pipeline, N1 SSE Graph Check, N5 Auto Rule Generator, Replay | 1, 2, 4 |
| **Shashanka N** (Eng23cy0036) | Frontend & Attack Simulator Lead | React dashboard, Streamlit Red-Team Lab, N4 Ledger UI, WebSocket, charts | 1, 4, 5, 6 |

---

## 16. Future Work & Roadmap

### 16.1 Immediate Next Steps (Stage 2)

1. Build the NetworkX CMDB graph for N1 structural verification
2. Implement the N3 Agent Watchdog with two-tier anomaly detection
3. Implement the N4 append-only SHA-256 + Ed25519 evidence ledger
4. Connect FastAPI ↔ OPA client for real-time tool authorization
5. Link Attack Lab Scenarios 3 and 5 to live N1 and N3 defense reactions

### 16.2 Medium-Term (Stages 3–4)

1. Build LangGraph agent swarm with Qwen3 specialists
2. Implement N2 Critique Agent for System-2 deliberation
3. Build deterministic XAI Evidence DAG with EGS invariant
4. Implement AEI-based autonomy gating with asymmetric trust
5. Build N5 auto rule generator with historical replay back-testing

### 16.3 Long-Term (Stages 5–6)

1. Build React Blue-Team analyst dashboard with live WebSocket streaming
2. Run comprehensive dual-screen live demonstrations
3. Execute 50-attack automated batch stress tests
4. Conduct 5 ablation studies isolating each N1–N5 method
5. Generate publication-quality figures and LaTeX tables
6. Submit to IEEE/ACM conference/journal

### 16.4 Research Extensions

- Fine-tuning Qwen3 via LoRA with analyst correction pairs
- Real-time Wazuh/Suricata integration via syslog forwarding
- Multi-tenant SOC support with RBAC
- Federated learning across SOC deployments

---

## 17. References

| # | Citation |
|:---:|:---|
| [4] | AgentSOC — Multi-agent SOC triage framework |
| [5] | CORTEX — Collaborative multi-agent threat analysis |
| [6] | Banstola et al. — LLM-based security operations |
| [7] | AgentDojo — NeurIPS 2024 adversarial agent benchmark |
| [8] | Zhan et al. — Prompt injection attacks on LLM agents |
| [9] | Perez & Ribeiro — LLM jailbreak taxonomy |
| [10] | AgentPoison — Knowledge base poisoning attacks |
| [11] | MINJA — Memory injection attacks on AI agents |
| [12] | ADR — Agent behavioral anomaly detection |
| [13] | AgentSpec — Runtime specification for secure agents |
| [14] | DARPA TC — Transparent Computing engagement datasets |
| [15] | OWASP LLM Top-10 — LLM application security risks |
| [16] | NIST AI 100-2e2025 — AI adversarial ML taxonomy |
| [19] | KAIROS — Provenance graph-based APT detection |
| [20] | Crosby & Wallach — Tamper-evident hash chain logging |
| [21] | RulePilot — Automated detection rule synthesis |
| [22] | RuleLLM — LLM-guided security rule generation |

---

> **Document generated:** 20 November 2026  
> **Source workspace:** `G:\SecureAgent_SOC\`  
> **Report scope:** End-to-end coverage from data findings and collection through implementation, testing, and remaining roadmap.
