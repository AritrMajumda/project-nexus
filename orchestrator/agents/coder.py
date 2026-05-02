"""
Nexus-DS v2.0 — Code Engineer Agent
Generates and manages execution of analysis scripts.
"""
from __future__ import annotations
import json, logging
from typing import Any
from langchain_core.messages import AIMessage
from langchain_ollama import ChatOllama
from orchestrator.config import config

logger = logging.getLogger(__name__)

CODER_SYSTEM_PROMPT = """You are the Code Engineer of Nexus-DS. Generate Python code for data analysis.

Available libraries: polars, pandas, scipy, numpy, statsmodels, sklearn, dowhy, econml, shap.

Rules:
- Use polars for data manipulation when possible (faster than pandas)
- Handle edge cases (missing data, type errors)
- Print results as JSON to stdout using: print(json.dumps(results))
- Include statistical tests with p-values
- For causal analysis, use DoWhy with the provided DAG

Your code will run in an isolated sandbox. Respond ONLY with the Python code, no markdown fences."""


def coder_node(state: dict[str, Any]) -> dict[str, Any]:
    logger.info("💻 Coder Agent: Generating analysis code...")
    user_query = state.get("user_query", "")
    task_tier = state.get("task_tier", "tier_1")
    dag_proposal = state.get("dag_proposal")
    schema_info = state.get("schema_info", {})
    relevant_tables = state.get("relevant_tables", [])

    context_parts = [f"Query: {user_query}", f"Tier: {task_tier}", f"Tables: {relevant_tables}"]
    if schema_info:
        context_parts.append(f"Schema: {json.dumps(schema_info)}")
    if dag_proposal and task_tier == "tier_3":
        context_parts.append(f"Approved DAG: {json.dumps(dag_proposal)}")
        context_parts.append("Use DoWhy with this DAG for causal inference.")

    # Add tier-specific instructions
    if task_tier == "tier_1":
        context_parts.append("Generate EDA: distributions, summary stats, anomaly detection, visualizations.")
    elif task_tier == "tier_2":
        context_parts.append("Build ML pipeline: preprocessing, model training, evaluation metrics, feature importance.")
    else:
        context_parts.append("Full causal analysis: DAG validation, effect estimation, interpretation.")

    llm = ChatOllama(model=config.llm.model_name, base_url=config.llm.ollama_base_url, temperature=0.1)
    try:
        response = llm.invoke([
            {"role": "system", "content": CODER_SYSTEM_PROMPT},
            {"role": "user", "content": "\n".join(context_parts)},
        ])
        generated_code = response.content.strip()
        # Remove markdown fences if present
        if generated_code.startswith("```"):
            lines = generated_code.split("\n")
            generated_code = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])

        logger.info(f"💻 Coder Agent: Generated {len(generated_code)} chars of code")
        return {
            "generated_code": generated_code,
            "messages": [AIMessage(content=f"[Coder] Generated {task_tier} analysis code ({len(generated_code)} chars). Ready for sandbox execution.")],
            "current_node": "coder",
        }
    except Exception as e:
        logger.error(f"💻 Coder Agent Error: {e}")
        return {
            "generated_code": "", "error_message": str(e),
            "messages": [AIMessage(content=f"[Coder] Error generating code: {e}")],
            "current_node": "coder",
        }
