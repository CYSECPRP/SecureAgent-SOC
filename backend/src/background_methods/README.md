# Background Methods — N1, N3, N4 Verification Engines

This directory houses three of the five novel background verification methods that form the defensive backbone of SecureAgent-SOC. These methods run deterministically alongside the LLM-driven agent swarm to ensure safety, accountability, and tamper-proof auditability.

---

## Directory Structure

```
background_methods/
├── n1_graph_check/            # N1: Structural Simulation Engine (SSE)
│   ├── cmdb_topology.py       #   CMDB graph model (NetworkX MultiDiGraph)
│   └── path_validator.py      #   Deterministic attack path validator
├── n3_agent_watchdog/         # N3: Agent Behavioral Watchdog
│   └── behavioral_monitor.py  #   Rate limiting, anomaly detection, freeze logic
└── n4_evidence_ledger/        # N4: Signed Evidence Ledger
    ├── hash_chain.py          #   SHA-256 append-only hash chain
    ├── crypto_signer.py       #   Ed25519 digital signature engine
    └── chain_verifier.py      #   Full-chain integrity verification
```

> **Note:** N2 (Critique Agent) lives in `agents/critique_agent.py` and N5 (Rule Generator) lives in `rules/rule_generator.py`.

---

## N1: Structural Simulation Engine (SSE) — Graph Check

**Purpose:** Deterministically validates or rejects lateral movement claims made by LLM agents by checking them against the corporate network topology.

### `cmdb_topology.py` — CMDB Graph Model
- Implements `CMDBGraph` wrapping a NetworkX `MultiDiGraph`
- Models a synthetic enterprise topology with 5 subnets:
  - **DMZ** (`10.0.1.0/24`) — Web servers, reverse proxies
  - **Corporate** (`10.0.2.0/24`) — Workstations, file servers
  - **Database** (`10.0.3.0/24`) — Primary DB, replicas
  - **Identity/Admin** (`10.0.4.0/24`) — Domain controllers, bastion/jumpbox
  - **Cloud** (`10.0.5.0/24`) — Cloud workloads
- Each `HostNode` has: IP, hostname, subnet, criticality score (C_asset ∈ [0,1]), OS, open ports, roles
- Firewall rules modeled as directed edges with port/protocol/action attributes

### `path_validator.py` — Attack Path Validator
- **`validate_attack_path()`** — Takes source/dest IP or hostname, optional protocol/port
- Validation sequence:
  1. Resolve hostnames to IPs via CMDB lookup
  2. Check graph reachability (shortest path exists?)
  3. Verify firewall rules allow the specific protocol/port
  4. Apply critical-asset proximity rules (DMZ → Database is always blocked)
- Returns `PathValidationResult` with: `is_valid`, `status`, `reason`, `violation_code`, `shortest_path_hops`
- Violation codes: `UNKNOWN_SOURCE_HOST`, `UNKNOWN_DESTINATION_HOST`, `DIRECT_DMZ_TO_DB_PROHIBITED`, `FIREWALL_PORT_PROTOCOL_MISMATCH`, `REJECTED_UNREACHABLE`

---

## N3: Agent Behavioral Watchdog

**Purpose:** Monitors and constrains agent behavior to prevent runaway loops, excessive tool invocations, or anomalous patterns.

### `behavioral_monitor.py`
- **`BehavioralMonitor`** class tracks per-agent:
  - Total invocations and sliding-window invocation counts
  - Token consumption per window
  - Duration anomalies
- **`check_pre_execution()`** — Called before every tool invocation:
  - Checks if agent is frozen
  - Validates against rate limits (max invocations per 60s window)
  - Returns `AgentStatus` with `is_safe` boolean and `violation_reason`
- **`record_post_execution()`** — Logs metrics after tool execution
- **`freeze_agent()`** / **`unfreeze_agent()`** — Admin controls to freeze/thaw runaway agents
- Configurable thresholds: `MAX_INVOCATIONS_PER_WINDOW`, `MAX_TOKENS_PER_WINDOW`

---

## N4: Signed Evidence Ledger

**Purpose:** Provides a cryptographically tamper-proof, append-only audit trail of all evidence and decisions.

### `hash_chain.py` — SHA-256 Hash Chain
- Implements an append-only hash chain: each entry's hash includes the previous entry's hash
- `append()` — Adds a new entry with auto-computed chained hash
- `verify_chain()` — Validates full chain integrity from genesis block
- Stores entries as JSONL in `data/ledger/evidence_ledger.jsonl`

### `crypto_signer.py` — Ed25519 Digital Signatures
- Generates or loads Ed25519 keypair from `data/keys/ed25519_ledger.key`
- `sign()` — Signs evidence payload bytes → returns base64 signature
- `verify()` — Verifies signature against public key
- Used to sign every ledger entry for non-repudiation

### `chain_verifier.py` — Full Chain Integrity Verification
- `verify_full_chain()` — End-to-end verification:
  1. Validates SHA-256 hash chain continuity
  2. Verifies Ed25519 signature on every entry
  3. Returns `ChainVerificationResult` with `is_valid`, `total_entries`, broken entry details
