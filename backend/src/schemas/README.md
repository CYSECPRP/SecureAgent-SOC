# Schemas — Data Models, Enums & ORM Tables

Centralized data model definitions used across the entire backend.

---

## Files

### `enums.py` — Enumeration Types
Defines all enum constants:

| Enum | Values | Usage |
|------|--------|-------|
| `TelemetrySource` | `WAZUH`, `SURICATA`, `EMAIL`, `LANL`, `ADVERSARIAL_BENCHMARK` | Alert source classification |
| `AlertSeverity` | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` | Alert priority levels |
| `AlertStatus` | `NEW`, `TRIAGING`, `CLOSED`, `ESCALATED` | Alert lifecycle states |
| `Verdict` | `BENIGN`, `SUSPICIOUS`, `MALICIOUS` | Agent triage verdicts |
| `AgentState` | `ACTIVE`, `FROZEN`, `DEGRADED` | N3 watchdog states |
| `AutonomyLevel` | `L1`, `L2`, `L3`, `L4` | AEI autonomy tiers |

### `api_schemas.py` — Pydantic Request/Response Models
Pydantic v2 models for API serialization:

- **Ingestion:** `AlertCreate`, `AlertIngestResponse`
- **Alerts:** `AlertRead`, `AlertCountResponse`
- **Triage:** `TriageRequest`, `TriageResponse`
- **Governance:** `FeedbackRequest`, `TrustScoreResponse`, `XAIDAGResponse`
- **Rules:** `RuleGenerateRequest`, `GeneratedRule`, `BacktestResult`, `DeployRequest`
- **Watchdog:** `WatchdogStatusResponse`, `WatchdogResetRequest`
- **Ledger:** `LedgerRecord`, `LedgerVerification`
- **SSE/Topology:** `PathValidationRequest`, `PathValidationResponse`

### `orm_tables.py` — SQLAlchemy ORM Models
Async SQLAlchemy 2.0 ORM table definitions:

| Table | Purpose |
|-------|---------|
| `AlertModel` | Raw and processed security alerts |
| `IncidentModel` | Triage incidents with verdicts |
| `EvidenceNodeModel` | Evidence artifacts with provenance |
| `LedgerEntryModel` | Signed evidence ledger entries |
| `AgentMetricModel` | Agent performance metrics |
| `GeneratedRuleModel` | Auto-generated detection rules |

All tables use UUID primary keys and timestamp tracking.
