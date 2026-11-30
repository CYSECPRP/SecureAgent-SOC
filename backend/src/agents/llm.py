"""
Ollama LLM Client (Qwen2.5:7B).
Provides asynchronous chat completion, JSON schema enforcement, and native function calling.
"""

import json
import logging
import time
from typing import Any, Dict, List, Optional
import httpx
from src.config import settings

logger = logging.getLogger("secureagent.agents.llm")


class OllamaClient:
    """Async client interfacing with local Ollama daemon."""

    def __init__(
        self,
        base_url: Optional[str] = None,
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        provider: Optional[str] = None,
    ):
        self.provider = (provider or settings.LLM_PROVIDER).lower()
        self.base_url = base_url or (
            settings.VLLM_BASE_URL if self.provider == "vllm" else settings.OLLAMA_BASE_URL
        )
        self.model = model or settings.LLM_MODEL
        self.temperature = settings.LLM_TEMPERATURE if temperature is None else temperature

    async def chat(
        self,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        json_format: bool = False,
        timeout: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Send chat completion request to configured LLM provider (ollama | vllm | mock).
        Returns response dictionary with keys: 'role', 'content', 'tool_calls', 'latency_ms'.
        """
        if self.provider == "mock":
            return {"role": "assistant", "content": "", "tool_calls": [], "latency_ms": 0.0}

        url = f"{self.base_url}/api/chat"
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": self.temperature,
                "num_predict": settings.LLM_MAX_TOKENS,
            },
        }
        if tools:
            payload["tools"] = tools
        if json_format:
            payload["format"] = "json"

        t0 = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(url, json=payload)
                elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 3)
                if resp.status_code == 200:
                    data = resp.json()
                    message = data.get("message", {})
                    logger.info("[LLM RUNTIME] model=%s completed in %.2fms", self.model, elapsed_ms)
                    return {
                        "role": message.get("role", "assistant"),
                        "content": message.get("content", ""),
                        "tool_calls": message.get("tool_calls", []),
                        "latency_ms": elapsed_ms,
                    }
                logger.error(f"Ollama returned HTTP {resp.status_code} in {elapsed_ms:.2f}ms: {resp.text}")
                return {"role": "assistant", "content": "", "tool_calls": [], "latency_ms": elapsed_ms}
        except Exception as e:
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 3)
            logger.error(f"Error querying Ollama on {url} after {elapsed_ms:.2f}ms: {e}")
            return {"role": "assistant", "content": "", "tool_calls": [], "latency_ms": elapsed_ms}


# Singleton LLM instance
ollama_llm = OllamaClient()

