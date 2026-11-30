# Build from the repository root (docker-compose.prod.yml does this):
#   docker build -f redteam_lab/Dockerfile .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY redteam_lab/requirements.lock redteam_lab/requirements.lock
RUN pip install --require-hashes -r redteam_lab/requirements.lock

# The stress-test view runs the backend guardrails and the evaluation scripts in-process.
COPY backend/src backend/src
COPY evaluation evaluation
COPY redteam_lab/app.py redteam_lab/app.py

# Attack samples come from data/splits/evaluation, which docker-compose mounts at runtime.
RUN useradd --create-home --uid 10001 app \
    && mkdir -p data/splits/evaluation \
    && chown -R app:app evaluation
USER app

EXPOSE 8501

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8501/_stcore/health', timeout=4)"]

CMD ["streamlit", "run", "redteam_lab/app.py", "--server.port=8501", "--server.address=0.0.0.0", "--server.headless=true", "--browser.gatherUsageStats=false"]
