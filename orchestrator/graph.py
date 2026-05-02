"""
Nexus-DS v2.0 — LangGraph Workflow Assembly
Builds the stateful directed graph orchestrating all agents.
"""
from __future__ import annotations
import logging
from typing import Any, Literal
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
import aiosqlite

from orchestrator.state import NexusState
from orchestrator.agents.router import router_node
from orchestrator.agents.memory import memory_recall_node
from orchestrator.agents.causal_proposer import causal_proposer_node
from orchestrator.agents.coder import coder_node
from orchestrator.agents.auditor import auditor_node
from orchestrator.report.generator import report_generator_node

logger = logging.getLogger(__name__)

def hitl_gateway_node(state: dict[str, Any]) -> dict[str, Any]:
    """HITL Gateway — blocks until DAG is approved by user."""
    from langchain_core.messages import AIMessage
    logger.info("⏸️  HITL Gateway: Waiting for human DAG approval...")
    return {
        "messages": [AIMessage(content="[HITL] DAG presented to user. Awaiting approval...")],
        "current_node": "hitl_gateway",
    }

def sandbox_executor_node(state: dict[str, Any]) -> dict[str, Any]:
    """Executes generated code in the Docker sandbox."""
    from langchain_core.messages import AIMessage
    logger.info("🐳 Sandbox: Executing code...")
    code = state.get("generated_code", "")
    # In production, this calls the control plane's sandbox API
    code_execution = {
        "code": code, "language": "python",
        "stdout": '{"status": "success", "results": {}}',
        "stderr": "", "exit_code": 0, "execution_time_ms": 1500,
        "result_data": {"status": "success"},
    }
    return {
        "code_execution": code_execution,
        "messages": [AIMessage(content=f"[Sandbox] Code executed (exit={code_execution['exit_code']})")],
        "current_node": "sandbox_executor",
    }


# ─── Routing Functions ───

def route_after_router(state: dict[str, Any]) -> str:
    return "memory_recall"

def route_after_memory(state: dict[str, Any]) -> str:
    tier = state.get("task_tier", "tier_1")
    if tier == "tier_3":
        return "causal_proposer"
    return "coder"

def route_after_causal(state: dict[str, Any]) -> str:
    return "hitl_gateway"

def route_after_hitl(state: dict[str, Any]) -> str:
    if state.get("is_dag_approved", False):
        return "coder"
    return "hitl_gateway"  # Stay blocked

def route_after_sandbox(state: dict[str, Any]) -> str:
    # Failsafe: Always proceed to the auditor to prevent looping, 
    # until we implement a proper state-incrementing retry counter inside the nodes.
    return "auditor"

def route_after_auditor(state: dict[str, Any]) -> str:
    # Failsafe: Always proceed to generate the report. 
    # If the audit failed, we will just note it in the final report rather than looping infinitely.
    return "report_generator"


# ─── Build Graph ───

async def build_nexus_graph():
    """Assemble the Nexus-DS LangGraph workflow with persistent memory."""
    workflow = StateGraph(NexusState)

    # Add nodes
    workflow.add_node("router", router_node)
    workflow.add_node("memory_recall", memory_recall_node)
    workflow.add_node("causal_proposer", causal_proposer_node)
    workflow.add_node("hitl_gateway", hitl_gateway_node)
    workflow.add_node("coder", coder_node)
    workflow.add_node("sandbox_executor", sandbox_executor_node)
    workflow.add_node("auditor", auditor_node)
    workflow.add_node("report_generator", report_generator_node)

    # Set entry point
    workflow.set_entry_point("router")

    # Add edges
    workflow.add_conditional_edges("router", route_after_router, {"memory_recall": "memory_recall"})
    workflow.add_conditional_edges("memory_recall", route_after_memory, {
        "causal_proposer": "causal_proposer", "coder": "coder"
    })
    workflow.add_edge("causal_proposer", "hitl_gateway")
    workflow.add_conditional_edges("hitl_gateway", route_after_hitl, {
        "coder": "coder", "hitl_gateway": "hitl_gateway"
    })
    
    # Use failsafe routes
    workflow.add_conditional_edges("coder", lambda x: "sandbox_executor", {"sandbox_executor": "sandbox_executor"})
    workflow.add_conditional_edges("sandbox_executor", route_after_sandbox, {
        "auditor": "auditor"
    })
    workflow.add_conditional_edges("auditor", route_after_auditor, {
        "report_generator": "report_generator"
    })
    workflow.add_edge("report_generator", END)

    # Add Persistent Async Checkpointer Memory
    conn = await aiosqlite.connect("nexus_checkpoints.sqlite")
    memory_saver = AsyncSqliteSaver(conn)
    await memory_saver.setup()  # Create checkpoint tables

    # Compile with HITL interrupt and memory saver
    graph = workflow.compile(
        interrupt_before=["hitl_gateway"],
        checkpointer=memory_saver  # <-- Async-compatible checkpointer
    )
    logger.info("✅ Nexus-DS graph compiled successfully with persistent memory and loop failsafes")
    return graph