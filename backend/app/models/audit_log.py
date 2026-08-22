"""Audit log model for tracking user actions."""
from datetime import datetime
from typing import Any, Optional

from beanie import Document
from pydantic import Field


class AuditLog(Document):
    """Immutable-style audit records for compliance and debugging."""

    user_id: Optional[str] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    before_state: Optional[dict[str, Any]] = None
    after_state: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    status: str = "success"
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "audit_logs"
        indexes = [("user_id",), ("resource_type",), ("timestamp",)]
