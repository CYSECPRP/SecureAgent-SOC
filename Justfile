# Justfile for SecureAgent-SOC
# Modern, single-file cross-platform command runner (replaces Makefile)

# Use Windows Command Prompt on Windows instead of requiring sh/bash
[windows]
set shell := ["cmd.exe", "/c"]

# Detect python executable (prefers active venv, then ../venv_w, then ../venv_u, then .venv, then system python)
python := if env_var_or_default("VIRTUAL_ENV", "") != "" {
    "python"
} else if path_exists("../venv_w/Scripts/python.exe") == "true" {
    "../venv_w/Scripts/python.exe"
} else if path_exists("venv_w/Scripts/python.exe") == "true" {
    "venv_w/Scripts/python.exe"
} else if path_exists(".venv/Scripts/python.exe") == "true" {
    ".venv/Scripts/python.exe"
} else if path_exists("../venv_u/bin/python") == "true" {
    "../venv_u/bin/python"
} else if path_exists("venv_u/bin/python") == "true" {
    "venv_u/bin/python"
} else if path_exists(".venv/bin/python") == "true" {
    ".venv/bin/python"
} else {
    "python"
}

# Default recipe: display available commands
default:
    @just --list

# Start Docker infrastructure (Postgres, Redis, Qdrant, OPA)
up:
    docker compose up -d

# Stop Docker infrastructure
down:
    docker compose down

# Run backend pytest test suite
test:
    cd backend && {{python}} -m pytest -v

# Run backend FastAPI dev server on :8000
dev:
    cd backend && {{python}} -m uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload

# Run Streamlit Red-Team Attack Simulation Lab on :8501
sim:
    {{python}} -m streamlit run attack_simulator/app.py --server.port 8501

# Run Stage 5 Blue-Team Analyst Dashboard on :5173
ui:
    cd frontend && npm run dev

# Build Stage 5 Blue-Team Analyst Dashboard for production
build-ui:
    cd frontend && npm run build

# Remove cache files and temporary test artifacts (Windows)
[windows]
clean:
    powershell -NoProfile -Command "Get-ChildItem -Path . -Recurse -Force -Directory -Filter '__pycache__' | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue; Get-ChildItem -Path . -Recurse -Force -Directory -Filter '.pytest_cache' | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue; Get-ChildItem -Path . -Recurse -Force -Filter '*.pyc' | Remove-Item -Force -ErrorAction SilentlyContinue"
    @echo [INFO] Clean complete.

# Remove cache files and temporary test artifacts (Linux / macOS)
[unix]
clean:
    find . -type d -name "__pycache__" -exec rm -rf {} +
    find . -type d -name ".pytest_cache" -exec rm -rf {} +
    find . -name "*.pyc" -delete
    @echo "[INFO] Clean complete."
