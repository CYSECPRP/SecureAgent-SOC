#!/usr/bin/env bash
# Runs once when the codespace is created.
set -euo pipefail

python -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r backend/requirements.txt -r redteam_lab/requirements.txt

(cd frontend && npm ci --no-audit --no-fund)

# Local settings from the template. A codespace has no GPU for Qwen2.5:7B, so use the built-in mock LLM.
if [[ ! -f .env ]]; then
  sed 's/^LLM_PROVIDER=.*/LLM_PROVIDER=mock/' .env.example > .env
  if [[ -n "${CODESPACE_NAME:-}" ]]; then
    lab_url="https://${CODESPACE_NAME}-8501.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
    sed -i "s|^VITE_REDTEAM_LAB_URL=.*|VITE_REDTEAM_LAB_URL=${lab_url}|" .env
  fi
fi

# The Red-Team Lab only needs a few evaluation files, not the full 535 MB of data.
git lfs pull --include "data/splits/evaluation/agentdojo_adversarial_injections.jsonl,data/splits/evaluation/phishing_test_set.jsonl,data/splits/evaluation/lateral_hop_attacks.jsonl" \
  || echo "Could not download the evaluation data; some lab scenarios will show no samples."
