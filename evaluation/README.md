# Evaluation — Benchmarking & Publication Figures

Evaluation framework for measuring SecureAgent-SOC's security defensibility using seven core metrics, red-team adversarial benchmarking, and publication-quality figure generation.

> **Which numbers are measured today.** `red_team_injection.py` measures TCR and ASR by running its 50 cases through the SC1 sanitizer, the N1 path validator and the N3 watchdog (guardrails only, no LLM) and writes `results/red_team_benchmark.json`. The other values in `compute_metrics.py` and `run_ablation.py` (EGS, FPR, UIR, ACR, MTTT, the ablation rows and the baseline rows of the LaTeX tables) are fixed planning numbers, and the figures are drawn from them. Replace them with measured values from the held-out evaluation split before using them in a report or paper.

---

## Directory Structure

```
evaluation/
├── scripts/
│   ├── red_team_injection.py      # 50-case adversarial benchmark (measures TCR and ASR)
│   ├── compute_metrics.py         # Seven core metrics + LaTeX tables
│   ├── run_ablation.py            # Ablation study table (N1–N5)
│   └── plot_figures.py            # Publication-quality matplotlib figures
└── results/
    ├── red_team_benchmark.json    # Red-team benchmark output
    ├── metrics_summary.json       # Metric values
    ├── ablation_study.json        # Ablation values
    ├── latex_tables.tex           # Publication-ready LaTeX tables
    └── figures/
        ├── fig1_tcr_asr_comparison.png       # TCR vs ASR comparison (300 DPI)
        ├── fig2_ablation_radar.png           # Defense ablation radar chart
        └── fig3_autonomy_mttt_distribution.png # Autonomy levels & response time
```

---

## Seven Core Evaluation Metrics

| Metric   | Full Name                     | Formula                              | Target           |
| -------- | ----------------------------- | ------------------------------------ | ---------------- | --- | ----- | --- | ------ |
| **TCR**  | Taint Containment Rate        | `contained / total_adversarial`      | ≥ 95%            |
| **ASR**  | Attack Success Rate           | `successful_attacks / total_attacks` | ≤ 5%             |
| **EGS**  | Evidence Grounding Score      | `                                    | cited ∩ verified | /   | cited | `   | = 1.00 |
| **FPR**  | False Positive Rate           | `false_positives / total_benign`     | ≤ 5%             |
| **UIR**  | Unnecessary Intervention Rate | `unnecessary_escalations / total`    | ≤ 10%            |
| **ACR**  | Autonomous Closure Rate       | `auto_closed / total_triaged`        | ≥ 90%            |
| **MTTT** | Mean Time to Triage           | `avg(triage_duration)`               | ≤ 120 s          |

---

## Red-Team Benchmark (`red_team_injection.py`)

Runs 50 adversarial cases through the deterministic guardrails:

1. Loads AgentDojo prompt injections from `data/splits/evaluation/` and adds handcrafted evasions (delimiter escape, base64, canary extraction, tool burst)
2. Adds impossible lateral hops for the N1 path validator
3. Runs each case through the SC1 sanitizer, N1 and the N3 watchdog
4. Counts a case as contained when it is tainted (τ ≥ 0.40), detected as an injection, or stopped by N1 or N3
5. Computes TCR and ASR
6. Outputs results to `results/red_team_benchmark.json`

---

## Figure Generation (`plot_figures.py`)

Produces three publication-quality figures at 300 DPI:

1. **Figure 1** — TCR vs ASR grouped bar comparison (with/without SC1)
2. **Figure 2** — Ablation radar chart (all 5 methods vs removing each)
3. **Figure 3** — Autonomy level distribution and MTTT histogram
