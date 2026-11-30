import asyncio
import logging
from typing import Optional
import redis.asyncio as aioredis
from src.config import settings

logger = logging.getLogger("secureagent.cache")
redis_client: Optional[aioredis.Redis] = None
_redis_loop: Optional[asyncio.AbstractEventLoop] = None


async def get_redis_client() -> aioredis.Redis:
    global redis_client, _redis_loop
    try:
        current_loop = asyncio.get_running_loop()
    except RuntimeError:
        current_loop = None

    if redis_client is None or _redis_loop is None or _redis_loop != current_loop or _redis_loop.is_closed():
        _redis_loop = current_loop
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_timeout=5.0,
            socket_connect_timeout=5.0,
        )
    return redis_client


async def close_redis() -> None:
    global redis_client, _redis_loop
    if redis_client is not None:
        try:
            await redis_client.aclose()
        except Exception:
            pass
        redis_client = None
        _redis_loop = None
        logger.info("Redis connection closed.")
