"""FeedbackTemplate model."""
from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Any

class FeedbackTemplate(Document):
    teacher_id: Any  # ObjectId reference to Teacher
    template_text: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "feedback_templates"
        indexes = [("teacher_id",)]
