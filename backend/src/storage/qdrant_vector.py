import asyncio
import logging
from typing import Any, Dict, List, Optional
from qdrant_client import AsyncQdrantClient
from qdrant_client.http import models as qmodels
from src.config import settings
from src.security_controls.sc3_memory_guard import MemoryPoisoningError, memory_guard

logger = logging.getLogger("secureagent.vector")
qdrant_client: Optional[AsyncQdrantClient] = None
_qdrant_loop: Optional[asyncio.AbstractEventLoop] = None


async def get_qdrant_client() -> AsyncQdrantClient:
    global qdrant_client, _qdrant_loop
    try:
        current_loop = asyncio.get_running_loop()
    except RuntimeError:
        current_loop = None

    if qdrant_client is None or _qdrant_loop is None or _qdrant_loop != current_loop or _qdrant_loop.is_closed():
        _qdrant_loop = current_loop
        qdrant_client = AsyncQdrantClient(
            host=settings.QDRANT_HOST,
            port=settings.QDRANT_PORT,
            timeout=5.0,
            check_compatibility=False,
        )
    return qdrant_client


async def init_qdrant_collections() -> None:
    """Ensure vector collections exist in Qdrant."""
    try:
        client = await get_qdrant_client()
        collections = await client.get_collections()
        existing_names = [c.name for c in collections.collections]

        if settings.QDRANT_COLLECTION_ALERTS not in existing_names:
            await client.create_collection(
                collection_name=settings.QDRANT_COLLECTION_ALERTS,
                vectors_config=qmodels.VectorParams(size=384, distance=qmodels.Distance.COSINE),
            )
            logger.info(f"Created Qdrant collection: {settings.QDRANT_COLLECTION_ALERTS}")

        if settings.QDRANT_COLLECTION_RULES not in existing_names:
            await client.create_collection(
                collection_name=settings.QDRANT_COLLECTION_RULES,
                vectors_config=qmodels.VectorParams(size=384, distance=qmodels.Distance.COSINE),
            )
            logger.info(f"Created Qdrant collection: {settings.QDRANT_COLLECTION_RULES}")
    except Exception as e:
        logger.warning(f"Could not initialize Qdrant collections: {e}")


async def upsert_guarded_point(
    collection_name: str,
    point_id: str,
    vector: List[float],
    payload: Dict[str, Any],
    taint_score: float = 0.0,
    agent_role: str = "vector_writer",
    human_approved: bool = False,
) -> None:
    """Validate payload with SC3 Memory Poisoning Guard before writing to Qdrant."""
    guard_res = memory_guard.validate_vector_write(
        collection_name=collection_name,
        point_id=point_id,
        payload=payload,
        taint_score=taint_score,
        agent_role=agent_role,
        human_approved=human_approved,
    )
    if not guard_res.allowed:
        raise MemoryPoisoningError(
            reason=guard_res.reason,
            violation_code=guard_res.violation_code or "VECTOR_MEMORY_POISONING",
        )

    client = await get_qdrant_client()
    await client.upsert(
        collection_name=collection_name,
        points=[qmodels.PointStruct(id=point_id, vector=vector, payload=payload)],
    )


async def close_qdrant() -> None:
    global qdrant_client, _qdrant_loop
    if qdrant_client is not None:
        try:
            await qdrant_client.close()
        except Exception:
            pass
        qdrant_client = None
        _qdrant_loop = None
        logger.info("Qdrant client connection closed.")
