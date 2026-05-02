"""
Nexus-DS v2.0 — Configuration Management
Loads settings from environment variables with sensible defaults.
"""

import os
from dataclasses import dataclass, field
from dotenv import load_dotenv

load_dotenv()


@dataclass
class LLMConfig:
    """LLM provider configuration."""
    ollama_base_url: str = field(default_factory=lambda: os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"))
    model_name: str = field(default_factory=lambda: os.getenv("LLM_MODEL", "qwen2.5-coder:7b"))
    temperature: float = 0.1
    max_tokens: int = 4096


@dataclass
class DatabaseConfig:
    """PostgreSQL configuration."""
    url: str = field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL",
            "postgresql://nexus:nexus_secret@localhost:5432/nexus_ds"
        )
    )


@dataclass
class RedisConfig:
    """Redis configuration for short-term state."""
    url: str = field(
        default_factory=lambda: os.getenv("REDIS_URL", "redis://localhost:6379/0")
    )
    ttl_seconds: int = 3600  # 1 hour default TTL for state


@dataclass
class VectorStoreConfig:
    """ChromaDB vector store configuration."""
    persist_directory: str = field(
        default_factory=lambda: os.getenv("CHROMA_PERSIST_DIR", "./data/chromadb")
    )
    collection_name: str = "nexus_memory"


@dataclass
class SandboxConfig:
    """Docker sandbox configuration."""
    control_plane_url: str = field(
        default_factory=lambda: os.getenv("CONTROL_PLANE_URL", "http://localhost:8080")
    )
    timeout: int = field(
        default_factory=lambda: int(os.getenv("SANDBOX_TIMEOUT", "120"))
    )


@dataclass
class NexusConfig:
    """Root configuration object."""
    llm: LLMConfig = field(default_factory=LLMConfig)
    database: DatabaseConfig = field(default_factory=DatabaseConfig)
    redis: RedisConfig = field(default_factory=RedisConfig)
    vector_store: VectorStoreConfig = field(default_factory=VectorStoreConfig)
    sandbox: SandboxConfig = field(default_factory=SandboxConfig)
    log_level: str = field(default_factory=lambda: os.getenv("LOG_LEVEL", "info"))


# Singleton config instance
config = NexusConfig()
