"""
Nexus-DS v2.0 — Redis State Manager
Short-term state checkpointing for in-progress analyses.
"""
from __future__ import annotations
import json, logging
from typing import Any
import redis
from orchestrator.config import config

logger = logging.getLogger(__name__)


class RedisStateManager:
    """Manages short-term state checkpoints in Redis."""

    def __init__(self):
        try:
            self.client = redis.from_url(config.redis.url, decode_responses=True)
            self.client.ping()
            self.ttl = config.redis.ttl_seconds
            logger.info("✅ Redis state manager connected")
        except Exception as e:
            logger.warning(f"⚠️ Redis connection failed: {e}")
            self.client = None

    def _key(self, task_id: str) -> str:
        return f"nexus:state:{task_id}"

    def save_checkpoint(self, task_id: str, state: dict[str, Any]) -> bool:
        if not self.client:
            return False
        try:
            serializable = {}
            for k, v in state.items():
                try:
                    json.dumps(v)
                    serializable[k] = v
                except (TypeError, ValueError):
                    serializable[k] = str(v)
            self.client.setex(self._key(task_id), self.ttl, json.dumps(serializable))
            return True
        except Exception as e:
            logger.error(f"Redis save error: {e}")
            return False

    def load_checkpoint(self, task_id: str) -> dict[str, Any] | None:
        if not self.client:
            return None
        try:
            data = self.client.get(self._key(task_id))
            return json.loads(data) if data else None
        except Exception as e:
            logger.error(f"Redis load error: {e}")
            return None

    def delete_checkpoint(self, task_id: str) -> bool:
        if not self.client:
            return False
        try:
            self.client.delete(self._key(task_id))
            return True
        except:
            return False

    def update_status(self, task_id: str, status: str, node: str = "") -> bool:
        if not self.client:
            return False
        try:
            self.client.hset(f"nexus:status:{task_id}", mapping={"status": status, "current_node": node})
            self.client.expire(f"nexus:status:{task_id}", self.ttl)
            return True
        except:
            return False

    def get_status(self, task_id: str) -> dict[str, str] | None:
        if not self.client:
            return None
        try:
            return self.client.hgetall(f"nexus:status:{task_id}") or None
        except:
            return None
