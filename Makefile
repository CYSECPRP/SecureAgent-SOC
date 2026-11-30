.PHONY: help up down test dev sim clean

# Path to virtual environment (handles spaces in path)
VENV_U ?= $(CURDIR)/../venv_u
PY ?= "$(VENV_U)/bin/python3"

help:
	@echo "SecureAgent-SOC Build & Run Automation"
	@echo "  make up      - Start Docker infrastructure (Postgres, Redis, Qdrant, OPA)"
	@echo "  make down    - Stop Docker infrastructure"
	@echo "  make test    - Run backend pytest test suite"
	@echo "  make dev     - Run backend FastAPI dev server on :8000"
	@echo "  make attack  - Run Red-Team Attack Simulation Lab on :8501"
	@echo "  make ui      - Run Blue-Team Analyst Dashboard on :5173"
	@echo "  make clean   - Remove cache files and temporary test artifacts"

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

reset-data:
	$(PY) backend/scripts/reset_dashboard_data.py

clean:
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -type d -name ".pytest_cache" -exec rm -rf {} +
