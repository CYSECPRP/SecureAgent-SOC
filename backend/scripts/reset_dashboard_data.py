"""
Script to clean/reset all dashboard telemetry, alerts, incidents, Redis queues, and evidence ledger.
Usage:
    python backend/scripts/reset_dashboard_data.py
"""

import asyncio
import os
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from sqlalchemy import text
from src.storage.postgres_db import engine
from src.storage.redis_cache import get_redis_client, close_redis


async def reset_database():
    """Truncates all runtime SOC tables in PostgreSQL."""
    print("[1/3] Truncating PostgreSQL tables...")
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "TRUNCATE TABLE alerts, incidents, evidence_nodes, ledger_entries, agent_metrics, generated_rules CASCADE;"
            )
        )
    print("      ✓ PostgreSQL tables truncated: alerts, incidents, evidence_nodes, ledger_entries, agent_metrics, generated_rules")


async def reset_redis():
    """Flushes all Redis deduplication keys, queue streams, and counters."""
    print("[2/3] Flushing Redis cache and queues...")
    redis = await get_redis_client()
    await redis.flushall()
    await close_redis()
    print("      ✓ Redis FLUSHALL completed (queues and dedup keys reset)")


def reset_evidence_ledger():
    """Empties the forensic evidence ledger JSONL file."""
    print("[3/3] Resetting N4 Evidence Ledger file...")
    ledger_path = Path(backend_dir).parent / "data" / "ledger" / "evidence_ledger.jsonl"
    if ledger_path.exists():
        with open(ledger_path, "w", encoding="utf-8") as f:
            pass  # Truncate to 0 bytes
        print(f"      ✓ Truncated {ledger_path.resolve()}")
    else:
        print("      - No ledger file found to truncate.")


async def main():
    print("=" * 70)
    print(" SECUREAGENT-SOC: RESETTING ALL DASHBOARD DATA")
    print("=" * 70)
    await reset_database()
    await reset_redis()
    reset_evidence_ledger()
    print("=" * 70)
    print(" ALL DATA CLEANED SUCCESSFULLY!")
    print(" The Dashboard and Alert Stream will now show 0 alerts.")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(main())
