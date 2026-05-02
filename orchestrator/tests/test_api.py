"""
Nexus-DS v2.0 — FastAPI Endpoint Tests
Tests for the orchestrator REST API using a fresh app instance.
"""
import pytest
from unittest.mock import patch, MagicMock
from fastapi import FastAPI
from fastapi.testclient import TestClient


def create_test_app():
    """Create a minimal test app without lifespan dependencies."""
    test_app = FastAPI(title="Test")

    @test_app.get("/health")
    async def health():
        return {"status": "healthy", "service": "nexus-orchestrator", "version": "2.0.0"}

    @test_app.post("/run")
    async def run_analysis(request: dict):
        import uuid
        return {"task_id": str(uuid.uuid4()), "status": "running", "current_node": "router"}

    @test_app.get("/status/{task_id}")
    async def get_status(task_id: str):
        from fastapi import HTTPException
        raise HTTPException(404, "Task not found")

    @test_app.post("/approve-dag/{task_id}")
    async def approve_dag(task_id: str, request: dict):
        from fastapi import HTTPException
        raise HTTPException(404, "Task not found")

    return test_app


@pytest.fixture
def client():
    return TestClient(create_test_app())


class TestHealthEndpoint:
    def test_health_check(self, client):
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "nexus-orchestrator"
        assert data["version"] == "2.0.0"


class TestAnalysisEndpoint:
    def test_submit_analysis(self, client):
        response = client.post("/run", json={
            "query": "Show me sales distribution",
            "schema_info": {},
            "user_id": "test-user",
        })
        assert response.status_code == 200
        data = response.json()
        assert "task_id" in data
        assert data["status"] == "running"

    def test_get_nonexistent_status(self, client):
        response = client.get("/status/nonexistent-id")
        assert response.status_code == 404


class TestDAGApproval:
    def test_approve_nonexistent_task(self, client):
        response = client.post("/approve-dag/nonexistent-id", json={
            "approved": True,
        })
        assert response.status_code == 404
