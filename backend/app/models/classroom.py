"""Classroom model."""
from datetime import datetime
from typing import Any, List, Optional
from beanie import Document, Indexed
from pydantic import Field


class Classroom(Document):
    class_name: Indexed(str, unique=True)
    subject_ids: List[str] = Field(default_factory=list)
    teacher_id: Any  # ObjectId reference to owning Teacher
    institution_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "classrooms"
