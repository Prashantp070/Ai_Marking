"""ExamBlueprint model."""
from datetime import datetime
from typing import List, Dict
from beanie import Document, Indexed
from pydantic import Field


class ExamBlueprint(Document):
    class_id: Indexed(str)
    subject: Indexed(str)
    topics: List[str] = []
    difficulty_ratio: Dict[str, float] = Field(default_factory=lambda: {"easy": 0.4, "medium": 0.4, "hard": 0.2})
    total_marks: float = 100.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "exam_blueprints"
        indexes = [("class_id",), ("subject",)]
