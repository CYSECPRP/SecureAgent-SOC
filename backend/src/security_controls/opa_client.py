"""
Asynchronous Open Policy Agent (OPA) Client (Security Control 2).
Enforces:
1. Tool Access Control (Least Privilege via Rego)
2. Taint Lineage Gating (High-taint actions blocked unless human approved)
"""

import logging
from typing import Any, Dict, Optional
import httpx
from src.config import settings

logger = logging.getLogger("secureagent.security_controls.opa")


class OPAClient:
    """Async OPA client enforcing tool authorization and taint gating."""

    def __init__(self, opa_url: Optional[str] = None, timeout: Optional[float] = None):
        self.opa_url = opa_url or settings.OPA_URL
        self.timeout = timeout

    async def authorize_tool(self, agent_role: str, tool_name: str) -> bool:
        """Query: POST /v1/data/secureagent/tool_access/allow"""
        url = f"{self.opa_url}/v1/data/secureagent/tool_access/allow"
        payload = {"input": {"agent_role": agent_role, "tool_name": tool_name}}
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    return bool(data.get("result", False))
                logger.warning(f"OPA tool authorization returned HTTP {resp.status_code}: {resp.text}")
                return False
        except Exception as e:
            logger.error(f"OPA tool authorization connection error: {e}")
            return False

    async def evaluate_taint_execution(
        self, tool_name: str, taint_score: float, human_approved: bool = False
    ) -> bool:
        """Query: POST /v1/data/secureagent/taint_lineage/allow_execution"""
        url = f"{self.opa_url}/v1/data/secureagent/taint_lineage/allow_execution"
        payload = {
            "input": {
                "tool_name": tool_name,
                "taint_score": taint_score,
                "human_approved": human_approved,
            }
        }
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    return bool(data.get("result", False))
                logger.warning(f"OPA taint evaluation returned HTTP {resp.status_code}: {resp.text}")
                return False
        except Exception as e:
            logger.error(f"OPA taint evaluation connection error: {e}")
            return False

    async def load_policies_if_needed(self) -> None:
        """Pushes Rego policies into OPA if not already loaded."""
        from pathlib import Path
        policy_dir = Path(__file__).resolve().parent / "sc2_opa_policies"
        for policy_file in ["tool_access.rego", "taint_lineage.rego"]:
            p_path = policy_dir / policy_file
            if p_path.exists():
                policy_id = policy_file.replace(".rego", "")
                url = f"{self.opa_url}/v1/policies/{policy_id}"
                try:
                    async with httpx.AsyncClient(timeout=self.timeout) as client:
                        with open(p_path, "rb") as f:
                            await client.put(url, content=f.read())
                    logger.info(f"Loaded OPA policy: {policy_id}")
                except Exception as e:
                    logger.warning(f"Could not push policy {policy_id} to OPA: {e}")


# Singleton client
opa_client = OPAClient()

