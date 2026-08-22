from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Any, List, Optional

class GradeDispute(Document):
    evaluation_id: Any  # ObjectId reference to EvaluationResult
    paper_id: Optional[Any] = None  # ObjectId reference to QuestionPaper
    question_number: int
    raised_by: str  # "student" or "teacher"
    reason: str
    status: str = "open"  # open, under_review, resolved
    resolution_notes: Optional[str] = None
    resolved_by: Optional[Any] = None  # user id of resolved person
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    
    # Collaborative dispute fields
    joined_students: List[dict] = Field(default_factory=list)  # list of {"student_id": str, "name": str, "evaluation_id": str, "reason": str}
    original_marks: Optional[float] = None
    override_marks: Optional[float] = None

    class Settings:
        name = "grade_disputes"
