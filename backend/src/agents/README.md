# Agents — Multi-Agent Swarm (LangGraph)

This directory implements the **LangGraph StateGraph** powering the SecureAgent-SOC multi-agent swarm. The swarm follows a **Router → Specialist → Critique → Quality Checker** pipeline with an adversarial debate loop.

---

## Architecture

```
                    ┌──────────────────┐
                    │   Router Node    │
                    │ (Content-Based)  │
                    └───────┬──────────┘
            ┌───────────────┼───────────────┐───────────────┐
            ▼               ▼               ▼               ▼
    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
    │   Phishing   │ │   Triage     │ │   Malware    │ │  Threat      │
    │  Specialist  │ │  Specialist  │ │  Specialist  │ │  Intel       │
    └──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
            └───────────────┼───────────────┘───────────────┘
                            ▼
                    ┌──────────────────┐
                    │  N2 Critique     │◄──────┐
                    │  (System-2)      │       │ Max 2 rounds
                    └───────┬──────────┘       │
                            │ OBJECTION?       │
                            ├──────────────────┘
                            │ AGREE
                            ▼
                    ┌──────────────────┐
                    │ Quality Checker  │
                    │ (EGS + AEI Gate) │
                    └──────────────────┘
```

---

## Files

### `graph.py` — Swarm Graph Builder
- **`router_node()`** — Inspects telemetry source and indicator keywords to assign the appropriate specialist agent
- **`route_specialist_decision()`** — Conditional edge routing to one of four specialist nodes
- **`route_critique_decision()`** — Routes to rebuttal (if `OBJECTION` and < 2 rounds) or quality checker
- **`build_soc_swarm_graph()`** — Constructs and compiles the full `StateGraph`
- **`soc_swarm_app`** — Singleton compiled graph instance

### `state.py` — Agent State Schema
Defines `AgentState` as a `TypedDict` carrying all shared state through the graph:
- `incident_id`, `alert_id`, `source`, `raw_payload`
- `taint_score` — Continuous untrusted input risk score (τ ∈ [0,1])
- `assigned_specialist` — Which specialist was selected by the router
- `evidence_nodes` — List of verified evidence collected by specialists
- `specialist_hypothesis` — The specialist's JSON verdict
- `critique_history` — Debate rounds between specialist and critique agent
- `critique_rounds` / `critique_decision` — Debate loop control
- `evidence_grounding_score` — EGS metric (1.0 = fully grounded)
- `final_verdict`, `confidence`, `autonomy_level`
- `requires_human_approval` — Set by taint-lineage governance

### `llm.py` — Ollama LLM Client
Async HTTP client interfacing with the local Ollama daemon:
- `chat()` — Sends messages to Qwen2.5:7B with optional JSON format enforcement
- `function_call()` — Native function calling interface
- Automatic fallback to mock responses if Ollama is unreachable

### `critique_agent.py` — N2 Adversarial Critique (System-2)
- **`verify_grounding_statically()`** — Deterministic checks for:
  - Missing/hallucinated evidence citations
  - Hallucinated attack paths contradicting N1 graph check
  - Unjustified severity (CRITICAL with low confidence)
- **`critique_node()`** — Runs static + LLM-based critique, escalates after 2 rounds
- **`specialist_rebuttal_node()`** — Specialist refines hypothesis in response to objections

### `quality_checker.py` — Final Quality Gate
- **`calculate_egs()`** — Evidence Grounding Score = `|cited ∩ verified| / |cited|`
- **`quality_checker_node()`** — Computes EGS, determines autonomy level (L1–L4), and applies the Autonomy Escalation Index (AEI) to decide auto-close vs. human escalation

---

## Specialists (`specialists/`)

Each specialist is a LangGraph node function that:
1. Executes domain-specific tools with OPA-enforced access control
2. Collects evidence nodes with provenance metadata
3. Prompts the LLM for a structured JSON hypothesis
4. Falls back to deterministic reasoning if LLM is unavailable

| Specialist | File | Domain | Key Tools |
|-----------|------|--------|-----------|
| `phishing_specialist_node` | `phishing.py` | Email & URL analysis | `whois_lookup`, `check_domain_reputation`, `extract_email_artifacts` |
| `triage_specialist_node` | `triage.py` | Network/auth events | `query_cmdb`, `check_firewall_rule`, `enrich_ip` |
| `malware_specialist_node` | `malware.py` | Binary & hash analysis | `check_virustotal`, `sandbox_detonation`, `query_yara` |
| `threat_intel_specialist_node` | `threat_intel.py` | IoC/C2 correlation | `query_feodo_c2`, `query_mitre_attack`, `correlate_campaign` |
