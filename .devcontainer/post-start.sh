#!/usr/bin/env bash
# Runs every time the codespace starts: waits for Docker, starts PostgreSQL, Redis, Qdrant and OPA,
# then starts the API (:8000), the website (:5173) and the Red-Team Lab (:8501) in the background.
set -euo pipefail

for _ in $(seq 1 30); do
  docker info >/dev/null 2>&1 && break
  sleep 2
done
docker compose up -d --wait

logs=/tmp/secureagent
mkdir -p "$logs"

# The services keep running after this script ends. Logs: /tmp/secureagent/*.log
(cd backend && setsid nohup ../.venv/bin/uvicorn src.main:app --host 0.0.0.0 --port 8000 >"$logs/api.log" 2>&1 </dev/null &)
(cd frontend && setsid nohup npm run dev >"$logs/website.log" 2>&1 </dev/null &)
setsid nohup .venv/bin/streamlit run redteam_lab/app.py --server.port 8501 --server.address 0.0.0.0 \
  --server.headless true >"$logs/lab.log" 2>&1 </dev/null &

# A new database gets the ten sample alerts the website's demo uses, triaged by the agents.
setsid nohup .venv/bin/python backend/scripts/export_demo_data.py --only-if-empty --out "$logs/snapshot.json" \
  >"$logs/seed.log" 2>&1 </dev/null &

echo "Website: port 5173, API: port 8000, Red-Team Lab: port 8501 (see the Ports tab)."
