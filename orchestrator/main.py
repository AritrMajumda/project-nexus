"""
Nexus-DS v2.0 — Orchestrator FastAPI Server
"""
from __future__ import annotations
import asyncio, json, logging, uuid, sqlite3
from typing import Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from orchestrator.config import config
from orchestrator.graph import build_nexus_graph
from orchestrator.memory.redis_state import RedisStateManager
from orchestrator.memory.vector_store import NexusVectorStore

# ─── Logging ───
logging.basicConfig(level=logging.INFO, format="%(asctime)s │ %(name)-25s │ %(levelname)-7s │ %(message)s")
logger = logging.getLogger("nexus.orchestrator")

# ─── Global State ───
nexus_graph = None
redis_state = None
vector_store = None
active_tasks: dict[str, dict] = {}
ws_connections: dict[str, list[WebSocket]] = {}

def init_dashboard_db():
    """Initialize SQLite database for Dashboard task history."""
    conn = sqlite3.connect("nexus_dashboard.sqlite")
    conn.execute('''CREATE TABLE IF NOT EXISTS tasks (
        task_id TEXT PRIMARY KEY,
        query TEXT,
        status TEXT,
        tier TEXT,
        confidence_score REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.commit()
    conn.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    global nexus_graph, redis_state, vector_store
    logger.info("🚀 Nexus-DS Orchestrator starting...")
    init_dashboard_db()
    nexus_graph = await build_nexus_graph()
    redis_state = RedisStateManager()
    vector_store = NexusVectorStore()
    yield
    logger.info("🛑 Nexus-DS Orchestrator shutting down")

app = FastAPI(title="Nexus-DS Orchestrator", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# ─── Request/Response Models ───
class AnalysisRequest(BaseModel):
    query: str
    schema_info: dict[str, Any] | None = Field(default_factory=dict)
    user_id: str = "anonymous"
    file_path: str | None = ""

class DAGApprovalRequest(BaseModel):
    approved: bool
    edited_nodes: list[dict] | None = None
    edited_edges: list[dict] | None = None

class TaskStatus(BaseModel):
    task_id: str
    status: str
    current_node: str = ""
    tier: str = ""
    confidence_score: float = 0.0
    messages: list[str] = []
    dag_proposal: dict | None = None
    report: dict | None = None
    created_at: str | None = None

# ─── API Endpoints ───
@app.get("/analyses")
async def get_analyses():
    """Fetch historical analyses for the dashboard."""
    conn = sqlite3.connect("nexus_dashboard.sqlite")
    conn.row_factory = sqlite3.Row
    rows = conn.execute("SELECT * FROM tasks ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(row) for row in rows]

# FIX: Renamed from /analysis to /run to match Golang Control Plane
@app.post("/run", response_model=TaskStatus)
async def run_analysis(request: AnalysisRequest):
    task_id = str(uuid.uuid4())
    
    # Insert into Dashboard DB
    conn = sqlite3.connect("nexus_dashboard.sqlite")
    conn.execute("INSERT INTO tasks (task_id, query, status, tier, confidence_score) VALUES (?, ?, ?, ?, ?)", 
                 (task_id, request.query, "running", "tier_1", 0.0))
    conn.commit()
    conn.close()

    initial_state = {
        "task_id": task_id, "user_query": request.query, "messages": [],
        "schema_info": request.schema_info or {}, "file_path": request.file_path or "",
        "task_tier": None, "current_node": "start", "error_message": "", "retry_count": 0,
    }
    active_tasks[task_id] = {"state": initial_state, "status": "running"}
    asyncio.create_task(_run_graph(task_id, initial_state))
    return TaskStatus(task_id=task_id, status="running", current_node="router")

async def _run_graph(task_id: str, initial_state: dict):
    try:
        config_dict = {"configurable": {"thread_id": task_id}}
        final_state = None
        async for event in nexus_graph.astream(initial_state, config=config_dict):
            for node_name, node_output in event.items():
                logger.info(f"📍 Task {task_id[:8]}: Node '{node_name}' completed")
                if redis_state: redis_state.update_status(task_id, "running", node_name)
                
                # Update DB continuously so Dashboard shows live tier
                if "task_tier" in node_output:
                    conn = sqlite3.connect("nexus_dashboard.sqlite")
                    conn.execute("UPDATE tasks SET tier = ? WHERE task_id = ?", (node_output["task_tier"], task_id))
                    conn.commit()
                    conn.close()

                await _broadcast(task_id, {"type": "node_update", "node": node_name, "task_id": task_id, "data": _sanitize(node_output)})
                final_state = node_output

                # FIX: Update active_tasks state in real-time so polling returns current progress
                task_state = active_tasks[task_id]["state"]
                task_state["current_node"] = node_name
                for key in ("task_tier", "dag_proposal", "report", "confidence_score",
                            "generated_code", "code_execution", "audit_results", "audit_passed",
                            "memory_context", "is_dag_approved", "error_message"):
                    if key in node_output:
                        task_state[key] = node_output[key]
                # Append messages (they use operator.add reducer in the graph)
                if "messages" in node_output:
                    existing = task_state.get("messages", [])
                    task_state["messages"] = existing + node_output["messages"]

                # FIX: Predict next node and broadcast "processing" so UI doesn't look frozen
                next_node = _predict_next_node(node_name, task_state)
                if next_node:
                    task_state["current_node"] = next_node
                    await _broadcast(task_id, {"type": "node_started", "node": next_node, "task_id": task_id})

        active_tasks[task_id]["status"] = "completed"
        if final_state:
            active_tasks[task_id]["state"].update(final_state)
            # Mark complete in DB
            conn = sqlite3.connect("nexus_dashboard.sqlite")
            conn.execute("UPDATE tasks SET status = ?, confidence_score = ? WHERE task_id = ?", 
                         ("completed", final_state.get("confidence_score", 0.0), task_id))
            conn.commit()
            conn.close()

        await _broadcast(task_id, {"type": "completed", "task_id": task_id})
    except Exception as e:
        logger.error(f"❌ Task {task_id[:8]} failed: {e}")
        active_tasks[task_id]["status"] = "failed"
        
        conn = sqlite3.connect("nexus_dashboard.sqlite")
        conn.execute("UPDATE tasks SET status = ? WHERE task_id = ?", ("failed", task_id))
        conn.commit()
        conn.close()

        await _broadcast(task_id, {"type": "error", "task_id": task_id, "error": str(e)})
        
    finally:
        # FIX: Ensure task is not left hanging "spinning" in the database if it crashes
        conn = sqlite3.connect("nexus_dashboard.sqlite")
        cursor = conn.cursor()
        cursor.execute("SELECT status FROM tasks WHERE task_id = ?", (task_id,))
        row = cursor.fetchone()
        if row and row[0] not in ("completed", "failed", "cancelled"):
             cursor.execute("UPDATE tasks SET status = ? WHERE task_id = ?", ("failed", task_id))
             conn.commit()
        conn.close()

def _predict_next_node(completed_node: str, state: dict) -> str | None:
    """Predict the next graph node based on routing logic, so the UI can show progress immediately."""
    routing = {
        "router": "memory_recall",
        "memory_recall": lambda s: "causal_proposer" if s.get("task_tier") == "tier_3" else "coder",
        "causal_proposer": "hitl_gateway",
        "hitl_gateway": lambda s: "coder" if s.get("is_dag_approved") else None,
        "coder": "sandbox_executor",
        "sandbox_executor": "auditor",
        "auditor": "report_generator",
        "report_generator": None,  # Terminal
    }
    nxt = routing.get(completed_node)
    if callable(nxt):
        return nxt(state)
    return nxt

def _sanitize(data: dict) -> dict:
    clean = {}
    for k, v in data.items():
        if k == "messages": clean[k] = [str(m.content) if hasattr(m, "content") else str(m) for m in v]
        else:
            try: json.dumps(v); clean[k] = v
            except: clean[k] = str(v)
    return clean

async def _broadcast(task_id: str, message: dict):
    if task_id in ws_connections:
        dead = []
        for ws in ws_connections[task_id]:
            try: await ws.send_json(message)
            except: dead.append(ws)
        for ws in dead: ws_connections[task_id].remove(ws)

@app.get("/analysis/{task_id}", response_model=TaskStatus)
async def get_status(task_id: str):
    # Try fetching from active tasks first
    if task_id in active_tasks:
        task = active_tasks[task_id]
        state = task["state"]
        msgs = [str(m.content) if hasattr(m, "content") else str(m) for m in state.get("messages", [])]
        return TaskStatus(
            task_id=task_id, status=task["status"],
            current_node=state.get("current_node") or "",
            tier=state.get("task_tier") or "",
            confidence_score=state.get("confidence_score", 0.0),
            messages=msgs[-20:],
            dag_proposal=state.get("dag_proposal"),
            report=state.get("report"),
        )
    
    # If server restarted, fetch history from LangGraph checkpointer!
    config_dict = {"configurable": {"thread_id": task_id}}
    state_snapshot = await nexus_graph.aget_state(config_dict)
    
    if state_snapshot and state_snapshot.values:
        state = state_snapshot.values
        msgs = [str(m.content) if hasattr(m, "content") else str(m) for m in state.get("messages", [])]
        
        # We also need to fetch basic task status from the dashboard DB
        conn = sqlite3.connect("nexus_dashboard.sqlite")
        conn.row_factory = sqlite3.Row
        db_task = conn.execute("SELECT * FROM tasks WHERE task_id = ?", (task_id,)).fetchone()
        conn.close()

        status = db_task["status"] if db_task else "completed"

        return TaskStatus(
            task_id=task_id, status=status,
            current_node=state.get("current_node") or "",
            tier=state.get("task_tier") or "",
            confidence_score=state.get("confidence_score", 0.0),
            messages=msgs[-20:],
            dag_proposal=state.get("dag_proposal"),
            report=state.get("report"),
        )

    raise HTTPException(404, "Task not found in active memory or checkpoints")

@app.post("/analysis/{task_id}/approve-dag")
async def approve_dag(task_id: str, request: DAGApprovalRequest):
    if task_id not in active_tasks:
        raise HTTPException(404, "Task not found in active memory.")
    state = active_tasks[task_id]["state"]
    if request.approved:
        state["is_dag_approved"] = True
        if request.edited_nodes: state["dag_proposal"]["nodes"] = request.edited_nodes
        if request.edited_edges: state["dag_proposal"]["edges"] = request.edited_edges
        
        # Resume the graph thread using the checkpointer
        config_dict = {"configurable": {"thread_id": task_id}}
        asyncio.create_task(_resume_graph(task_id, state, config_dict))
        return {"status": "approved", "message": "DAG approved. Resuming execution."}
    return {"status": "rejected", "message": "DAG rejected."}

async def _resume_graph(task_id: str, current_state: dict, config_dict: dict):
    """Resume a graph after HITL interruption."""
    try:
        await nexus_graph.aupdate_state(config_dict, {"is_dag_approved": True})
        # Resume from the checkpointer state (pass None to continue from checkpoint)
        async for event in nexus_graph.astream(None, config=config_dict):
            for node_name, node_output in event.items():
                logger.info(f"📍 Task {task_id[:8]} (resumed): Node '{node_name}' completed")
                if redis_state: redis_state.update_status(task_id, "running", node_name)
                await _broadcast(task_id, {"type": "node_update", "node": node_name, "task_id": task_id, "data": _sanitize(node_output)})

                # Update active_tasks state in real-time for polling
                if task_id in active_tasks:
                    task_state = active_tasks[task_id]["state"]
                    task_state["current_node"] = node_name
                    for key in ("task_tier", "dag_proposal", "report", "confidence_score",
                                "generated_code", "code_execution", "audit_results", "audit_passed",
                                "memory_context", "is_dag_approved", "error_message"):
                        if key in node_output:
                            task_state[key] = node_output[key]
                    if "messages" in node_output:
                        existing = task_state.get("messages", [])
                        task_state["messages"] = existing + node_output["messages"]

        active_tasks[task_id]["status"] = "completed"
        await _broadcast(task_id, {"type": "completed", "task_id": task_id})
    except Exception as e:
        logger.error(f"❌ Task {task_id[:8]} resume failed: {e}")
        active_tasks[task_id]["status"] = "failed"
        await _broadcast(task_id, {"type": "error", "task_id": task_id, "error": str(e)})

@app.websocket("/ws/{task_id}")
async def websocket_endpoint(websocket: WebSocket, task_id: str):
    await websocket.accept()
    if task_id not in ws_connections: ws_connections[task_id] = []
    ws_connections[task_id].append(websocket)
    try:
        while True: await websocket.receive_text()
    except WebSocketDisconnect:
        if task_id in ws_connections: ws_connections[task_id].remove(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)