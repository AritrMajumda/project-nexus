"""
Nexus-DS v2.0 — Agent State Definition
Defines the shared state schema used by all LangGraph nodes.
"""

from __future__ import annotations

import operator
from typing import Annotated, Any, Literal, Optional
from pydantic import BaseModel, Field
from langchain_core.messages import BaseMessage


# ─────────────────────────────────────────────
# Sub-Models for structured state fields
# ─────────────────────────────────────────────

class DAGProposal(BaseModel):
    """A proposed causal DAG for HITL approval."""
    nodes: list[dict[str, Any]] = Field(default_factory=list)
    edges: list[dict[str, Any]] = Field(default_factory=list)
    graph_dot: str = ""
    treatment: str = ""
    outcome: str = ""
    confounders: list[str] = Field(default_factory=list)


class AuditResult(BaseModel):
    """Result of a single refutation test."""
    test_type: str
    result: Literal["passed", "failed", "inconclusive"]
    original_estimate: float = 0.0
    refuted_estimate: float = 0.0
    p_value: float = 0.0
    details: dict[str, Any] = Field(default_factory=dict)


class CodeExecution(BaseModel):
    """Result from sandbox code execution."""
    code: str = ""
    language: str = "python"
    stdout: str = ""
    stderr: str = ""
    exit_code: int = -1
    execution_time_ms: int = 0
    result_data: dict[str, Any] = Field(default_factory=dict)


class MemoryContext(BaseModel):
    """Retrieved context from episodic / institutional memory."""
    business_rules: list[str] = Field(default_factory=list)
    past_hypotheses: list[dict[str, Any]] = Field(default_factory=list)
    known_constraints: list[str] = Field(default_factory=list)
    similar_analyses: list[dict[str, Any]] = Field(default_factory=list)


class ReportData(BaseModel):
    """Structured report output."""
    executive_summary: str = ""
    xai_narrative: str = ""
    chart_data: list[dict[str, Any]] = Field(default_factory=list)
    audit_summary: list[dict[str, Any]] = Field(default_factory=list)
    confidence_score: float = 0.0


# ─────────────────────────────────────────────
# Main Agent State (LangGraph TypedDict-style)
# ─────────────────────────────────────────────

from typing import TypedDict


class NexusState(TypedDict):
    """
    The shared state object passed between all LangGraph nodes.
    
    Uses Annotated reducers where needed:
    - messages: appended via operator.add
    - Other fields: overwritten on each update
    """
    # ── Core ──
    task_id: str
    user_query: str
    messages: Annotated[list[BaseMessage], operator.add]

    # ── Routing ──
    task_tier: Optional[str]  # "tier_1", "tier_2", "tier_3"
    relevant_tables: list[str]
    schema_info: dict[str, Any]
    file_path: str

    # ── Memory ──
    memory_context: Optional[dict[str, Any]]

    # ── Causal Modeling ──
    dag_proposal: Optional[dict[str, Any]]
    is_dag_approved: bool

    # ── Code Execution ──
    generated_code: str
    code_execution: Optional[dict[str, Any]]

    # ── Audit ──
    audit_results: list[dict[str, Any]]
    audit_passed: bool

    # ── Report ──
    report: Optional[dict[str, Any]]
    confidence_score: float

    # ── Control Flow ──
    current_node: str
    error_message: str
    retry_count: int
