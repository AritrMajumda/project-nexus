"""
Nexus-DS v2.0 — Report Generator
Produces structured multi-modal reports with XAI narratives.
"""
from __future__ import annotations
import json, logging
from typing import Any
from langchain_core.messages import AIMessage
from langchain_ollama import ChatOllama
from orchestrator.config import config

logger = logging.getLogger(__name__)

REPORT_PROMPT = """You are the Report Generator of Nexus-DS. Create a comprehensive analysis report.

Given the analysis results, audit outcomes, and confidence score, produce a report in JSON format:
{
    "executive_summary": "2-3 sentence high-level finding",
    "xai_narrative": "Plain English explanation of the results. Translate complex math into business language. Example: 'Feature X is the primary cause of the 10% drop in user engagement'",
    "key_findings": [{"finding": "...", "impact": "high/medium/low", "confidence": 0.95}],
    "chart_data": [{"type": "distribution|regression|bar|dag", "title": "...", "data": {...}}],
    "methodology": "Brief description of methods used",
    "limitations": ["limitation1", "limitation2"],
    "recommendations": ["action1", "action2"]
}
Respond ONLY with valid JSON."""


def report_generator_node(state: dict[str, Any]) -> dict[str, Any]:
    logger.info("📊 Report Generator: Building comprehensive report...")
    user_query = state.get("user_query", "")
    task_tier = state.get("task_tier", "tier_1")
    code_execution = state.get("code_execution", {})
    audit_results = state.get("audit_results", [])
    confidence_score = state.get("confidence_score", 0.0)
    dag_proposal = state.get("dag_proposal")

    context = [
        f"Original query: {user_query}",
        f"Analysis tier: {task_tier}",
        f"Confidence score: {confidence_score:.2%}",
        f"Audit results: {json.dumps(audit_results)}",
    ]
    if code_execution:
        context.append(f"Code output: {code_execution.get('stdout', 'N/A')}")
    if dag_proposal:
        context.append(f"Causal DAG: {json.dumps(dag_proposal)}")

    llm = ChatOllama(model=config.llm.model_name, base_url=config.llm.ollama_base_url, temperature=0.3)
    try:
        response = llm.invoke([
            {"role": "system", "content": REPORT_PROMPT},
            {"role": "user", "content": "\n".join(context)},
        ])
        
        content = response.content.strip()
        if content.startswith("```json"):
            content = content[7:]
        elif content.startswith("```"):
            content = content[3:]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()
        
        report_data = json.loads(content)

        # Enrich with audit summary
        report_data["audit_summary"] = [
            {
                "test": r.get("test_type", "unknown"),
                "result": r.get("result", "unknown"),
                "p_value": r.get("p_value", 0),
            }
            for r in audit_results
        ]
        report_data["confidence_score"] = confidence_score
        report_data["tier"] = task_tier

        # Add DAG visualization data if present
        if dag_proposal:
            report_data["dag_visualization"] = {
                "nodes": dag_proposal.get("nodes", []),
                "edges": dag_proposal.get("edges", []),
            }

        logger.info("📊 Report Generator: Report completed")
        return {
            "report": report_data,
            "messages": [AIMessage(content=f"[Report] Generated. Confidence: {confidence_score:.0%}")],
            "current_node": "report_generator",
        }
    except Exception as e:
        logger.error(f"📊 Report Error: {e}")
        fallback = {
            "executive_summary": f"Analysis of: {user_query}",
            "xai_narrative": "Report generation encountered an error. Raw results are available.",
            "confidence_score": confidence_score,
            "audit_summary": audit_results, "tier": task_tier,
        }
        return {
            "report": fallback,
            "messages": [AIMessage(content=f"[Report] Fallback report generated due to error: {e}")],
            "current_node": "report_generator",
        }
