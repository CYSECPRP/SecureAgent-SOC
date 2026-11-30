.PHONY: help up down test dev attack sim ui demo-data reset-data clean prod-up prod-down prod-logs backup

# Python: the active virtual environment, else ./.venv (Codespaces), else ../venv_u, else python3 (handles spaces in paths)
PY ?= $(shell if [ -n "$$VIRTUAL_ENV" ]; then echo python; \
	elif [ -x "$(CURDIR)/.venv/bin/python" ]; then echo '"$(CURDIR)/.venv/bin/python"'; \
	elif [ -x "$(CURDIR)/../venv_u/bin/python3" ]; then echo '"$(CURDIR)/../venv_u/bin/python3"'; \
	else echo python3; fi)
PROD = docker compose -f docker-compose.prod.yml

help:
	@echo "SecureAgent-SOC Build & Run Automation"
	@echo "  make up        - Start Docker infrastructure (Postgres, Redis, Qdrant, OPA)"
	@echo "  make down      - Stop Docker infrastructure"
	@echo "  make test      - Run backend pytest test suite"
	@echo "  make dev       - Run backend FastAPI dev server on :8000"
	@echo "  make attack    - Run Red-Team Attack Simulation Lab on :8501"
	@echo "  make ui        - Run the website and Blue-Team Analyst Dashboard on :5173"
	@echo "  make demo-data - Record the website's demo data from the running backend"
	@echo "  make clean     - Remove cache files and temporary test artifacts"
	@echo "  make prod-up   - Build and start the production stack (needs .env, see deploy/)"
	@echo "  make prod-down - Stop the production stack"
	@echo "  make prod-logs - Follow the production logs"
	@echo "  make backup    - Dump the production database to backups/"

up:
	docker compose up -d

down:
	docker compose down

test:
	cd backend && $(PY) -m pytest -v

dev:
	cd backend && $(PY) -m uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload

attack:
	$(PY) -m streamlit run redteam_lab/app.py --server.port 8501

sim: attack

ui:
	cd frontend && npm run dev

demo-data:
	$(PY) backend/scripts/export_demo_data.py

reset-data:
	$(PY) backend/scripts/reset_dashboard_data.py

clean:
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -type d -name ".pytest_cache" -exec rm -rf {} +

prod-up:
	$(PROD) up -d --build

prod-down:
	$(PROD) down

prod-logs:
	$(PROD) logs -f --tail=100

backup:
	./deploy/backup.sh
