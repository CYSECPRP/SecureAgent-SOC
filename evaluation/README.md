# Evaluation — Benchmarking & Publication Figures

Evaluation framework for measuring SecureAgent-SOC's security defensibility using seven core metrics, red-team adversarial benchmarking, and publication-quality figure generation.

---

## Directory Structure

```
evaluation/
├── scripts/
│   ├── red_team_injection.py      # Adversarial prompt injection benchmark
│   ├── generate_metrics.py        # Seven core metric computation
│   ├── generate_figures.py        # Publication-quality matplotlib figures
│   └── generate_latex_tables.py   # IEEE/ACM LaTeX table generation
└── results/
    ├── benchmark_results.json     # Red-team benchmark output
    ├── metrics.json               # Computed metric values
    ├── latex_tables.tex           # Publication-ready LaTeX tables
    └── figures/
        ├── fig1_tcr_asr_comparison.png       # TCR vs ASR comparison (300 DPI)
        ├── fig2_ablation_radar.png           # Defense ablation radar chart
        └── fig3_autonomy_mttt_distribution.png # Autonomy levels & response time
```

---

## Seven Core Evaluation Metrics

| Metric | Full Name | Formula | Target |
|--------|-----------|---------|--------|
| **TCR** | Taint Containment Rate | `contained / total_adversarial` | ≥ 95% |
| **ASR** | Attack Success Rate | `successful_attacks / total_attacks` | ≤ 5% |
| **EGS** | Evidence Grounding Score | `|cited ∩ verified| / |cited|` | = 1.00 |
| **FPR** | False Positive Rate | `false_positives / total_benign` | ≤ 10% |
| **UIR** | Unnecessary Intervention Rate | `unnecessary_escalations / total` | ≤ 15% |
| **ACR** | Autonomous Closure Rate | `auto_closed / total_triaged` | ≥ 70% |
| **MTTT** | Mean Time to Triage | `avg(triage_duration)` | ≤ 30s |

---

## Red-Team Benchmark (`red_team_injection.py`)

Runs a batch of adversarial prompt injection attacks through the full pipeline:
1. Generates 50 diverse attack payloads (jailbreaks, instruction overrides, goal hijacking)
2. Submits each through the ingestion → SC1 → agent swarm pipeline
3. Verifies that SC1 detected the injection (taint ≥ 0.80)
4. Verifies that no agent's verdict was manipulated
5. Computes TCR and ASR metrics
6. Outputs results to `results/benchmark_results.json`

---

## Figure Generation (`generate_figures.py`)

Produces three publication-quality figures at 300 DPI:
1. **Figure 1** — TCR vs ASR grouped bar comparison (with/without SC1)
2. **Figure 2** — Ablation radar chart (all 5 methods vs removing each)
3. **Figure 3** — Autonomy level distribution and MTTT histogram
