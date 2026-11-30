# Governance — Autonomy, Trust, Explainability & Feedback

The governance layer controls **how much autonomy** agents receive, **tracks trust** via EMA reward signals, provides **explainable AI reasoning graphs**, and collects **human feedback** for continuous improvement.

---

## Files

### `autonomy_gate.py` — Autonomy Escalation Index (AEI)
Implements the four-tier autonomy framework:

| Level | Label | Action | Condition |
|-------|-------|--------|-----------|
| **L1** | Full Autonomy | Auto-close | EGS = 1.0, confidence ≥ AEI_AUTOCLOSE (0.85), taint < threshold |
| **L2** | Notify | Auto-close + notify analyst | EGS = 1.0, moderate confidence |
| **L3** | Recommend | Present recommendation, await approval | EGS < 1.0 or taint above threshold |
| **L4** | Escalate | Full human review required | Critical action on high-taint input |

- **`compute_autonomy_level()`** — Evaluates EGS, confidence, taint score, and verdict to determine the tier
- **`requires_human_gate()`** — Boolean check for L3/L4 escalation
- Uses configurable thresholds from `config.py`

### `trust_manager.py` — EMA Trust Scoring
Tracks agent reliability using Exponential Moving Average:
- **`update_trust()`** — After each triage, adjusts trust score based on outcome
- **`get_trust_scores()`** — Returns current trust scores for all agents
- Reward formula: `trust_new = α_reward × reward + (1 - α_reward) × trust_old`
- Decay formula: `trust_new = (1 - α_decay) × trust_old` on timeout/failure

### `xai_dag.py` — Explainable AI Reasoning DAG
Generates interactive reasoning graphs for the frontend:
- **`build_xai_dag()`** — Constructs a directed acyclic graph with:
  - **Evidence nodes** (E1, E2, E3) — Source data, verification results
  - **Claim node** (C1) — Specialist's hypothesis
  - **Critique node** (CR1) — System-2 adversarial review
  - **Verdict node** (V1) — Final decision with autonomy tier
- Edges represent: `extracts`, `grounded_in`, `verifies`, `critiqued_by`, `governs`
- Output is compatible with React Flow for frontend rendering

### `lora_collector.py` — LoRA Fine-Tuning Feedback
Collects structured feedback for potential LoRA fine-tuning:
- **`collect_feedback()`** — Records analyst CONFIRM/OVERRIDE decisions
- Stores as JSONL in `data/lora_feedback.jsonl`
- Each record includes: incident context, agent hypothesis, analyst correction, timestamp
- Enables future fine-tuning of the local LLM on domain-specific SOC data
