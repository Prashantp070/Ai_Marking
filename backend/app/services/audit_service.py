"""Audit logging helpers for enterprise security and compliance."""
from typing import Any, Optional

from fastapi import Request

from app.models.audit_log import AuditLog


class AuditService:
    """Persist audit events for user actions."""

    @staticmethod
    async def log_action(
        *,
        user_id: Optional[str],
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        before_state: Optional[dict[str, Any]] = None,
        after_state: Optional[dict[str, Any]] = None,
        request: Optional[Request] = None,
        status: str = "success",
    ) -> None:
        """Write a structured audit record."""
        ip_address = None
        user_agent = None
        if request is not None:
            ip_address = request.client.host if request.client else None
            user_agent = request.headers.get("user-agent")

        await AuditLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            before_state=before_state,
            after_state=after_state,
            ip_address=ip_address,
            user_agent=user_agent,
            status=status,
        ).insert()
