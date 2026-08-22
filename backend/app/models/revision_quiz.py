"""RevisionQuiz model."""
from datetime import datetime
from typing import List, Dict, Any
from beanie import Document, Indexed
from pydantic import Field


class RevisionQuiz(Document):
    student_id: Indexed(str)
    subject_id: Indexed(str)
    questions: List[Dict[str, Any]] = []  # question, options, correct_idx
    score_obtained: int = 0
    xp_earned: int = 0
    completed: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "revision_quizzes"
        indexes = [("student_id",), ("subject_id",)]
