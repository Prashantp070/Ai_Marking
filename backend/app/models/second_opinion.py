"""SecondOpinionRequest model."""
from datetime import datetime
from typing import Any, Optional
from beanie import Document
from pydantic import Field

class SecondOpinionRequest(Document):
    evaluation_id: Any  # ObjectId reference to EvaluationResult
    question_number: int
    question_id: str  # Question ID string
    requested_by: Any  # ObjectId reference to Teacher who requested
    requested_by_name: str
    requested_to: Any  # ObjectId reference to Teacher invited
    requested_to_name: str
    message: str
    opinion: Optional[str] = None  # Peer opinion feedback text
    opinion_provided_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "second_opinion_requests"
        indexes = [("evaluation_id",), ("requested_to",), ("requested_by",)]
