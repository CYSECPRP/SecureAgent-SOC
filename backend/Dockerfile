FROM python:3.12-slim

# The image mirrors the repository layout (/app/backend, /app/data) so the default data paths in src/config.py work.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PYTHONPATH=/app/backend \
    EVIDENCE_LEDGER_PATH=/app/data/state/ledger/evidence_ledger.jsonl \
    LEDGER_KEY_PATH=/app/data/state/keys/ed25519_ledger.key \
    LORA_FEEDBACK_PATH=/app/data/state/lora_feedback.jsonl

WORKDIR /app/backend

COPY requirements.lock .
RUN pip install --require-hashes -r requirements.lock

COPY alembic.ini .
COPY migrations ./migrations
COPY src ./src

# data/state keeps the signed evidence ledger, its signing key and analyst feedback (mount a volume there).
RUN useradd --create-home --uid 10001 app \
    && mkdir -p /app/data/state \
    && chown -R app:app /app/data
USER app

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=4)"]

CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
