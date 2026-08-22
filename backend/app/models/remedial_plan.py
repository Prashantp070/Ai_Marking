"""RemedialPlan model."""
from datetime import datetime
from typing import List
from beanie import Document, Indexed
from pydantic import Field


class RemedialPlan(Document):
    student_id: Indexed(str)
    subject_id: Indexed(str)
    weak_topics: List[str] = []
    study_roadmap: str  # Markdown text
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "remedial_plans"
        indexes = [("student_id",), ("subject_id",)]
