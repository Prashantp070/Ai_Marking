"""Syllabus material model for teacher-shared classroom reference documents."""
from datetime import datetime
from typing import Optional, Any
from beanie import Document
from pydantic import Field

class SyllabusMaterial(Document):
    title: str
    subject: str
    teacher_id: Any  # ObjectId reference to Teacher
    teacher_name: str
    file_path: str
    file_name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "syllabus_materials"
        indexes = [("subject",), ("created_at",)]
