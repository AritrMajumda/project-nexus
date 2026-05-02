"""
Nexus-DS v2.0 — Vector Store (Institutional Memory)
ChromaDB-based long-term memory for business rules, hypotheses, and lessons learned.
"""
from __future__ import annotations
import logging, uuid
from typing import Any
from orchestrator.config import config

logger = logging.getLogger(__name__)


class NexusVectorStore:
    """Long-term institutional memory using ChromaDB."""

    def __init__(self):
        try:
            import chromadb
            self.client = chromadb.PersistentClient(path=config.vector_store.persist_directory)
            self.collection = self.client.get_or_create_collection(
                name=config.vector_store.collection_name,
                metadata={"hnsw:space": "cosine"},
            )
            logger.info(f"✅ Vector store initialized ({self.collection.count()} entries)")
        except Exception as e:
            logger.warning(f"⚠️ Vector store init failed: {e}")
            self.client = None
            self.collection = None

    def store_lesson(self, content: str, entry_type: str, domain: str = "",
                     metadata: dict[str, Any] | None = None) -> str:
        """Store a lesson learned or business rule."""
        if not self.collection:
            return ""
        doc_id = str(uuid.uuid4())
        meta = {"entry_type": entry_type, "domain": domain}
        if metadata:
            meta.update({k: str(v) for k, v in metadata.items()})
        self.collection.add(documents=[content], ids=[doc_id], metadatas=[meta])
        logger.info(f"📝 Stored {entry_type}: {content[:80]}...")
        return doc_id

    def recall_similar(self, query: str, n_results: int = 5) -> list[dict[str, Any]]:
        """Recall similar entries from memory."""
        if not self.collection or self.collection.count() == 0:
            return []
        results = self.collection.query(query_texts=[query], n_results=min(n_results, self.collection.count()))
        entries = []
        for i, doc in enumerate(results.get("documents", [[]])[0]):
            meta = results.get("metadatas", [[]])[0][i] if results.get("metadatas") else {}
            entries.append({"content": doc, "metadata": meta, "distance": results.get("distances", [[]])[0][i]})
        return entries

    def store_business_rule(self, rule: str, domain: str = "") -> str:
        return self.store_lesson(rule, "business_rule", domain)

    def store_failed_hypothesis(self, hypothesis: str, reason: str, domain: str = "") -> str:
        return self.store_lesson(hypothesis, "failed_hypothesis", domain, {"reason": reason})

    def store_successful_pipeline(self, description: str, tier: str, domain: str = "") -> str:
        return self.store_lesson(description, "successful_pipeline", domain, {"tier": tier})
