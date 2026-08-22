"""Assignment model."""
from datetime import datetime
from typing import Any, Optional
from beanie import Document, Indexed
from pydantic import Field


class Assignment(Document):
    title: str
    description: str
    class_id: Indexed(str)  # classroom name link
    subject_id: Indexed(str)  # subject name or id
    teacher_id: Any  # ObjectId link of owning teacher
    due_date: datetime
    max_marks: float = 100.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "assignments"
        indexes = [("class_id",), ("subject_id",), ("teacher_id",)]
