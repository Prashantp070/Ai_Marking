"""Notification model for storing alerts."""
from datetime import datetime
from beanie import Document
from pydantic import Field


class Notification(Document):
    """Stores in-app alerts for users (teachers, admins, etc.)."""

    user_id: str
    title: str
    message: str
    type: str = "info"  # info, success, warning, error
    is_read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "notifications"
        indexes = [("user_id",), ("is_read",)]
