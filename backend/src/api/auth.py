import hmac
from typing import List, Optional

from fastapi import Header, HTTPException, WebSocket, status

from src.config import settings


def _key_matches(supplied: str, keys: List[str]) -> bool:
    matched = False
    # Compare against every key so the response time does not reveal which key matched.
    for key in keys:
        matched |= hmac.compare_digest(supplied.encode("utf-8"), key.encode("utf-8"))
    return matched


async def require_api_key(x_api_key: Optional[str] = Header(default=None, alias="X-API-Key")) -> Optional[str]:
    """Accept the request when no keys are configured or when X-API-Key matches a configured key."""
    keys = settings.api_keys
    if not keys:
        return None
    if x_api_key and _key_matches(x_api_key, keys):
        return x_api_key

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Missing or invalid API key",
        headers={"WWW-Authenticate": "ApiKey"},
    )


def websocket_key_ok(websocket: WebSocket) -> bool:
    """Browsers cannot send headers when opening a WebSocket, so the key may also come as ?api_key=."""
    keys = settings.api_keys
    if not keys:
        return True
    supplied = websocket.headers.get("x-api-key") or websocket.query_params.get("api_key") or ""
    return bool(supplied) and _key_matches(supplied, keys)
