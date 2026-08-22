"""PeerEvaluation model."""
from datetime import datetime
from typing import Any, Dict
from beanie import Document, Indexed
from pydantic import Field


class PeerEvaluation(Document):
    submission_id: Any  # ObjectId of AssignmentSubmission
    evaluator_student_id: Indexed(str)  # student_id of peer reviewer
    marks: Dict[str, float]  # Q ID -> marks
    comments: str
    moderated: bool = False
    teacher_override_marks: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "peer_evaluations"
        indexes = [("submission_id",), ("evaluator_student_id",)]
