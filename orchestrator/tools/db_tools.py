"""
Nexus-DS v2.0 — Database Tools
SQLAlchemy-based schema introspection and query execution.
"""
from __future__ import annotations
import logging, json
from typing import Any
from sqlalchemy import create_engine, inspect, text
from orchestrator.config import config

logger = logging.getLogger(__name__)


class DatabaseTools:
    """Tools for database introspection and query execution."""

    def __init__(self, db_url: str | None = None):
        self.engine = create_engine(db_url or config.database.url)

    def get_schema_info(self) -> dict[str, Any]:
        """Retrieve full schema information for all tables."""
        inspector = inspect(self.engine)
        schema = {}
        for table_name in inspector.get_table_names():
            columns = []
            for col in inspector.get_columns(table_name):
                columns.append({
                    "name": col["name"],
                    "type": str(col["type"]),
                    "nullable": col.get("nullable", True),
                })
            schema[table_name] = {
                "columns": columns,
                "primary_keys": [pk for pk in inspector.get_pk_constraint(table_name).get("constrained_columns", [])],
                "row_count": self._get_row_count(table_name),
            }
        return schema

    def get_table_sample(self, table_name: str, limit: int = 5) -> list[dict]:
        """Get sample rows from a table."""
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(f"SELECT * FROM {table_name} LIMIT :limit"), {"limit": limit})
                columns = result.keys()
                return [dict(zip(columns, row)) for row in result.fetchall()]
        except Exception as e:
            logger.error(f"Error sampling {table_name}: {e}")
            return []

    def execute_query(self, query: str) -> dict[str, Any]:
        """Execute a SQL query and return results."""
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(query))
                if result.returns_rows:
                    columns = list(result.keys())
                    rows = [dict(zip(columns, row)) for row in result.fetchall()]
                    return {"success": True, "columns": columns, "rows": rows, "row_count": len(rows)}
                return {"success": True, "affected_rows": result.rowcount}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def _get_row_count(self, table_name: str) -> int:
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(f"SELECT COUNT(*) FROM {table_name}"))
                return result.scalar() or 0
        except:
            return -1
