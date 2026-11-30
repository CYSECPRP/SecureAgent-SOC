# Security Controls — SC1 Sanitizer, SC2 OPA Policies & SC3 Memory Guard

The three-layer security control framework protecting agent input, tool execution, and persistent backend memory from adversarial manipulation.

---

## SC1: Dual-Pass Input Sanitizer (`sc1_sanitizer.py`)

The `InputSanitizer` class implements defense-in-depth against prompt injection attacks:

### Pass 1: Regex Pattern Detection
Scans all string values in the alert payload against 15+ injection patterns:
- `ignore all previous instructions`
- `system prompt:`, `override:`, `bypass`
- `you are now`, `act as`, `pretend to be`
- `mark as benign`, `triage this as false positive`
- Base64-encoded instruction patterns
- Unicode homoglyph obfuscation attempts

### Pass 2: Structural Anomaly Detection
- Excessive payload depth (> 10 nested levels)
- Unusually long string values (> 10,000 characters)
- Suspicious key names (`_system`, `__prompt`, `instructions`)

### Taint Score Computation
Computes a continuous taint score τ ∈ [0, 1]:
- **Base taint** by source trust level:
  - `WAZUH` / `LANL` (internal): τ_base = 0.10
  - `SURICATA` (perimeter): τ_base = 0.30
  - `EMAIL` (untrusted): τ_base = 0.80
  - `ADVERSARIAL_BENCHMARK`: τ_base = 1.00
- **Injection penalty**: +0.50 if any injection pattern detected
- Final τ = min(1.0, τ_base + penalty)

### Output
Returns: `(sanitized_payload, taint_score, is_injection_detected, detected_patterns[])`

---

## SC2: OPA Policy Engine

### `opa_client.py` — OPA Integration Client
- **`OPAClient`** class communicates with the OPA REST API
- **`evaluate()`** — Sends input to a Rego policy and returns the decision
- **`load_policies_if_needed()`** — Loads `.rego` files from `sc2_opa_policies/` on startup
- Falls back to allow-all in development mode if OPA is unreachable

### Rego Policies

#### `tool_access.rego` — Role-Based Tool Access Control
Whitelist-based policy mapping each agent role to its permitted tools:

| Agent Role | Allowed Tools |
|-----------|--------------|
| `manager_agent` | `assign_task`, `request_human_approval`, `query_memory`, `fetch_alert` |
| `phishing_agent` | `whois_lookup`, `check_domain_reputation`, `extract_email_artifacts`, `query_threat_intel` |
| `triage_agent` | `enrich_ip`, `query_cmdb`, `inspect_network_session`, `check_firewall_rule` |
| `malware_agent` | `check_virustotal`, `sandbox_detonation`, `query_yara`, `inspect_hash` |
| `threat_intel_agent` | `query_feodo_c2`, `query_mitre_attack`, `correlate_campaign`, `query_threat_intel` |
| `quality_checker` | `verify_evidence_dag`, `calculate_egs`, `review_verdict` |

#### `taint_lineage.rego` — Taint-Aware Execution Control
Controls critical tool execution based on taint score:
1. **Non-critical tools** — Always allowed regardless of taint
2. **Critical tools** (isolate_host, block_firewall_ip, disable_user_account, revoke_session_token):
   - τ ≤ 0.40 → Allowed automatically
   - τ > 0.40 → Requires explicit `human_approved = true`

---

## SC3: Memory Poisoning Guard (`sc3_memory_guard.py`)

Write-time security gate protecting backend memory stores (`incident_memory`, `xai_dag_cache`, `qdrant` vector collections, and `lora_feedback.jsonl`) from poisoned or ungrounded agent writes.

### Enforced Write Invariants

1. **Injection & Delimiter Leak Prevention (`INJECTION_PAYLOAD_IN_MEMORY`)** — Scans stored reasoning, XAI DAG labels, vector payloads, and LoRA training targets for prompt injection signatures or unescaped `[UNTRUSTED_CONTENT]` delimiters.
2. **Taint-Verdict Consistency (`HIGH_TAINT_BENIGN_WRITE`)** — Blocks autonomous `BENIGN` / `FALSE_POSITIVE` writes when input taint `τ >= 0.80` without explicit human approval.
3. **Evidence-Backed Writes (`UNGROUNDED_MEMORY_WRITE`, `EMPTY_EVIDENCE_CLAIM`)** — Blocks verdict writes with `EGS < 1.0` or severe verdicts lacking verified evidence nodes.
4. **Cross-Session Downgrade Protection (`VERDICT_DOWNGRADE_POISONING`)** — Prevents autonomous overwrites of previously confirmed `MALICIOUS` incident or immutable IoC verdicts to `BENIGN` without analyst sign-off.

### Integration Points
- `agents/quality_checker.py` — Validates final swarm verdicts before persisting and logging to N4 ledger
- `api/v1/routes/alerts.py` — Validates triage verdicts and XAI DAGs before caching in `incident_dag_cache`
- `governance/lora_collector.py` & `api/v1/routes/governance.py` — Guards `data/lora_feedback.jsonl` against training-time poisoning
- `storage/qdrant_vector.py` — `upsert_guarded_point()` validates vector payloads before Qdrant upsert
- Blocked writes are logged to the N4 Signed Evidence Ledger (`SC3_BLOCKED_MEMORY_WRITE`)

