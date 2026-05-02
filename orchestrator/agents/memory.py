"""
Nexus-DS v2.0 — Episodic Memory Agent
Retrieves institutional knowledge from vector store and past analyses.
"""

from __future__ import annotations

import logging
from typing import Any

from langchain_core.messages import AIMessage

logger = logging.getLogger(__name__)


def memory_recall_node(state: dict[str, Any]) -> dict[str, Any]:
    """
    Episodic Memory Node.
    
    Queries the vector store for:
    - Previously failed hypotheses for similar data domains
    - Business rules provided in past sessions
    - Known confounders and technical constraints
    - Successful pipeline patterns for similar tasks
    """
    logger.info("🧠 Memory Agent: Retrieving institutional knowledge...")

    user_query = state.get("user_query", "")
    relevant_tables = state.get("relevant_tables", [])

    # Build search context
    search_context = f"{user_query} {' '.join(relevant_tables)}"

    memory_context = {
        "business_rules": [],
        "past_hypotheses": [],
        "known_constraints": [],
        "similar_analyses": [],
    }

    try:
        # Attempt to query vector store
        from orchestrator.memory.vector_store import NexusVectorStore
        
        store = NexusVectorStore()
        
        # Search for similar past analyses
        similar_results = store.recall_similar(search_context, n_results=5)
        
        for doc in similar_results:
            metadata = doc.get("metadata", {})
            entry_type = metadata.get("entry_type", "unknown")
            
            if entry_type == "business_rule":
                memory_context["business_rules"].append(doc.get("content", ""))
            elif entry_type == "failed_hypothesis":
                memory_context["past_hypotheses"].append({
                    "hypothesis": doc.get("content", ""),
                    "reason": metadata.get("reason", "unknown"),
                })
            elif entry_type == "technical_constraint":
                memory_context["known_constraints"].append(doc.get("content", ""))
            elif entry_type == "successful_pipeline":
                memory_context["similar_analyses"].append({
                    "description": doc.get("content", ""),
                    "tier": metadata.get("tier", "unknown"),
                })

        recall_summary = (
            f"Found {len(memory_context['business_rules'])} business rules, "
            f"{len(memory_context['past_hypotheses'])} past hypotheses, "
            f"{len(memory_context['known_constraints'])} constraints, "
            f"{len(memory_context['similar_analyses'])} similar analyses."
        )
        logger.info(f"🧠 Memory Agent: {recall_summary}")

    except Exception as e:
        logger.warning(f"🧠 Memory Agent: Vector store unavailable ({e}), proceeding without memory.")
        recall_summary = "No institutional memory available (vector store not connected)."

    return {
        "memory_context": memory_context,
        "messages": [AIMessage(content=f"[Memory] {recall_summary}")],
        "current_node": "memory_recall",
    }
