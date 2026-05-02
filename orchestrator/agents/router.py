"""
Nexus-DS v2.0 — Router / Architect Agent
Classifies task complexity and identifies relevant data sources.
"""

from __future__ import annotations

import json
import logging
from typing import Any

from langchain_core.messages import AIMessage
from langchain_ollama import ChatOllama

from orchestrator.config import config

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────
# Classification Prompt
# ─────────────────────────────────────────────

ROUTER_SYSTEM_PROMPT = """You are the Architect Agent of Nexus-DS, an autonomous data science platform.

Your job is to analyze a user's query and classify it into one of three complexity tiers:

**Tier 1 — Exploratory (Fast)**
Basic statistics, distributions, anomaly detection, simple visualizations.
Examples: "Show me the distribution of sales", "What are the top 10 customers?"

**Tier 2 — Predictive (Standard)**  
Machine learning pipelines, regression, classification, accuracy metrics.
Examples: "Predict churn rate", "Build a model for customer lifetime value"

**Tier 3 — Scientific (Deep)**
Causal inference, DAG modeling, counterfactual analysis, treatment effects.
Examples: "Does marketing spend cause revenue increase?", "What is the causal effect of pricing on demand?"

Given the user's query and available database schema, respond with a JSON object:
{
    "tier": "tier_1" | "tier_2" | "tier_3",
    "reasoning": "Brief explanation of why this tier was chosen",
    "relevant_tables": ["table1", "table2"],
    "key_variables": ["var1", "var2"],
    "suggested_approach": "Brief description of the analytical approach"
}

IMPORTANT: Respond ONLY with valid JSON. No markdown, no code fences.
"""


def router_node(state: dict[str, Any]) -> dict[str, Any]:
    """
    The Router / Architect Node.
    
    Classifies the incoming task into Tier 1/2/3 and identifies
    relevant database tables and variables.
    """
    logger.info("🏗️  Router Agent: Classifying task complexity...")

    user_query = state.get("user_query", "")
    schema_info = state.get("schema_info", {})

    # Build context message
    schema_context = ""
    if schema_info:
        schema_context = f"\n\nAvailable Database Schema:\n{json.dumps(schema_info, indent=2)}"

    llm = ChatOllama(
        model=config.llm.model_name,
        base_url=config.llm.ollama_base_url,
        temperature=config.llm.temperature,
    )

    messages = [
        {"role": "system", "content": ROUTER_SYSTEM_PROMPT},
        {"role": "user", "content": f"Query: {user_query}{schema_context}"},
    ]

    try:
        response = llm.invoke(messages)
        result = json.loads(response.content)

        tier = result.get("tier", "tier_1")
        relevant_tables = result.get("relevant_tables", [])
        reasoning = result.get("reasoning", "")

        logger.info(f"🏗️  Router Agent: Classified as {tier} — {reasoning}")

        return {
            "task_tier": tier,
            "relevant_tables": relevant_tables,
            "messages": [
                AIMessage(
                    content=f"[Architect] Task classified as {tier}. "
                    f"Reasoning: {reasoning}. "
                    f"Relevant tables: {', '.join(relevant_tables)}. "
                    f"Approach: {result.get('suggested_approach', 'N/A')}"
                )
            ],
            "current_node": "router",
        }

    except (json.JSONDecodeError, Exception) as e:
        logger.error(f"🏗️  Router Agent Error: {e}")
        return {
            "task_tier": "tier_1",
            "relevant_tables": [],
            "messages": [
                AIMessage(
                    content=f"[Architect] Classification failed ({e}), defaulting to Tier 1."
                )
            ],
            "current_node": "router",
            "error_message": str(e),
        }
