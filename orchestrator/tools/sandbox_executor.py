"""
Nexus-DS v2.0 — Sandbox Executor Tool
Manages code execution in isolated Docker containers via the control plane.
"""
from __future__ import annotations
import logging, json
from typing import Any
import httpx
from orchestrator.config import config

logger = logging.getLogger(__name__)


class SandboxExecutor:
    """Client for executing code in the Docker sandbox via control plane API."""

    def __init__(self):
        self.base_url = config.sandbox.control_plane_url
        self.timeout = config.sandbox.timeout

    async def execute_code(self, code: str, language: str = "python") -> dict[str, Any]:
        """Submit code for sandbox execution."""
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/v1/sandbox/execute",
                    json={"code": code, "language": language, "timeout": self.timeout},
                )
                if response.status_code == 200:
                    result = response.json()
                    logger.info(f"🐳 Sandbox: Execution completed (exit={result.get('exit_code')})")
                    return result
                else:
                    return {
                        "stdout": "", "stderr": f"HTTP {response.status_code}: {response.text}",
                        "exit_code": -1, "execution_time_ms": 0,
                    }
        except Exception as e:
            logger.error(f"🐳 Sandbox Error: {e}")
            return {
                "stdout": "", "stderr": str(e),
                "exit_code": -1, "execution_time_ms": 0,
            }

    def execute_code_sync(self, code: str, language: str = "python") -> dict[str, Any]:
        """Synchronous wrapper for code execution."""
        import asyncio
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    return pool.submit(asyncio.run, self.execute_code(code, language)).result()
            return loop.run_until_complete(self.execute_code(code, language))
        except RuntimeError:
            return asyncio.run(self.execute_code(code, language))
