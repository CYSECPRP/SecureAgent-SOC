# Storage — Database, Cache & Vector Search Connectors

Async connection managers for the three storage backends used by SecureAgent-SOC.

---

## Files

### `postgres_db.py` — PostgreSQL (AsyncPG)
- Creates an async SQLAlchemy engine with connection pooling (pool_size=10, max_overflow=20)
- **`init_db()`** — Runs `Base.metadata.create_all()` to initialize all ORM tables
- **`get_db_session()`** — FastAPI dependency yielding an `AsyncSession` with auto-commit/rollback

### `redis_cache.py` — Redis (aioredis)
- Singleton async Redis client with event-loop awareness (auto-recreates on loop change)
- **`get_redis_client()`** — Returns the shared async Redis connection
- **`close_redis()`** — Gracefully closes the connection on shutdown
- Used for: alert deduplication (10-minute TTL), priority queuing, session caching

### `qdrant_vector.py` — Qdrant Vector Database
- Async Qdrant client with event-loop-safe singleton management
- **`init_qdrant_collections()`** — Creates two vector collections on startup:
  - `soc_alerts` — 384-dimensional cosine similarity vectors for alert embeddings
  - `soc_rules` — 384-dimensional cosine similarity vectors for rule embeddings
- **`upsert_guarded_point()`** — Validates payload with SC3 Memory Poisoning Guard before upserting points to Qdrant
- **`close_qdrant()`** — Graceful shutdown
- Used for: semantic similarity search, nearest-neighbor alert matching, rule deduplication
