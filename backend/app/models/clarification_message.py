"""ClarificationMessage model."""
from datetime import datetime
from typing import Any, Optional
from beanie import Document, Indexed
from pydantic import Field


class ClarificationMessage(Document):
    evaluation_id: Any  # ObjectId of the EvaluationResult
    question_number: int
    student_id: Indexed(str)  # student login ID
    role: str  # "student" or "ai"
    message_text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "clarification_messages"
        indexes = [("evaluation_id",), ("student_id",), ("question_number",)]
