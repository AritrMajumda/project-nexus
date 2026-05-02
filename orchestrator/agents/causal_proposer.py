"""
Nexus-DS v2.0 — Causal Scientist Agent
Generates DAG proposals for causal analysis.
"""
from __future__ import annotations
import json, logging
from typing import Any
from langchain_core.messages import AIMessage
from langchain_ollama import ChatOllama
from orchestrator.config import config

logger = logging.getLogger(__name__)

CAUSAL_SYSTEM_PROMPT = """You are the Causal Scientist of Nexus-DS. Analyze the query and propose a DAG.
Identify: treatment, outcome, confounders, mediators, instruments.
Respond with JSON:
{"treatment":"var","outcome":"var","confounders":["v1"],"mediators":[],"instruments":[],
"graph_dot":"digraph{W->T;W->Y;T->Y;}",
"nodes":[{"id":"1","type":"treatment","data":{"label":"var"},"position":{"x":250,"y":0}}],
"edges":[{"id":"e1-2","source":"1","target":"2","animated":true}],
"reasoning":"explanation"}
Respond ONLY with valid JSON."""


def causal_proposer_node(state: dict[str, Any]) -> dict[str, Any]:
    logger.info("🔬 Causal Proposer: Generating DAG...")
    user_query = state.get("user_query", "")
    task_tier = state.get("task_tier", "tier_1")
    schema_info = state.get("schema_info", {})
    memory_context = state.get("memory_context", {})

    if task_tier in ("tier_1", "tier_2"):
        return {
            "dag_proposal": None, "is_dag_approved": True,
            "messages": [AIMessage(content=f"[Causal] {task_tier} — DAG not required.")],
            "current_node": "causal_proposer",
        }

    context = f"Query: {user_query}\nSchema: {json.dumps(schema_info, indent=2)}"
    if memory_context:
        rules = memory_context.get("business_rules", [])
        if rules:
            context += f"\nBusiness rules: {'; '.join(rules)}"

    llm = ChatOllama(model=config.llm.model_name, base_url=config.llm.ollama_base_url, temperature=0.1)
    try:
        response = llm.invoke([
            {"role": "system", "content": CAUSAL_SYSTEM_PROMPT},
            {"role": "user", "content": context},
        ])
        dag_data = json.loads(response.content)
        return {
            "dag_proposal": dag_data, "is_dag_approved": False,
            "messages": [AIMessage(content=f"[Causal] DAG: {dag_data.get('treatment')} → {dag_data.get('outcome')}. Awaiting approval.")],
            "current_node": "causal_proposer",
        }
    except Exception as e:
        fallback = {
            "treatment": "treatment_var", "outcome": "outcome_var", "confounders": [],
            "nodes": [
                {"id": "1", "type": "treatment", "data": {"label": "Treatment"}, "position": {"x": 250, "y": 0}},
                {"id": "2", "type": "outcome", "data": {"label": "Outcome"}, "position": {"x": 250, "y": 300}},
            ],
            "edges": [{"id": "e1-2", "source": "1", "target": "2", "animated": True}],
            "graph_dot": "digraph { Treatment -> Outcome; }", "reasoning": f"Fallback: {e}",
        }
        return {
            "dag_proposal": fallback, "is_dag_approved": False,
            "messages": [AIMessage(content=f"[Causal] Error ({e}), fallback DAG created.")],
            "current_node": "causal_proposer", "error_message": str(e),
        }
