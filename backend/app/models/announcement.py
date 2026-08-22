"""Announcement model for class-wide and institution-wide announcements."""
from datetime import datetime
from typing import Optional, List, Dict
from beanie import Document
from pydantic import Field

class Announcement(Document):
    title: str
    message: str
    created_by: str  # User ID of creator (teacher or admin)
    created_by_role: str  # "teacher" or "admin"
    created_by_name: str  # Name of creator
    scope: str  # "class" or "institution"
    class_id: Optional[str] = None  # Scoped class section name if scope is "class"
    attachment_path: Optional[str] = None  # PDF attachment path if any
    attachment_name: Optional[str] = None  # Display name of attachment
    is_calendar_event: bool = False
    event_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "announcements"
        indexes = [("scope",), ("class_id",), ("created_at",)]
