"""AssignmentSubmission model."""
from datetime import datetime
from typing import Any, Optional
from beanie import Document, Indexed
from pydantic import Field


class AssignmentSubmission(Document):
    assignment_id: Any  # ObjectId of the Assignment
    student_id: Indexed(str)  # student login ID
    student_name: str
    submission_text: Optional[str] = None
    file_name: Optional[str] = None
    file_content: Optional[str] = None  # Mock content or description
    submitted_at: datetime = Field(default_factory=datetime.utcnow)
    status: str = "pending"  # "pending", "approved", "rejected"
    marks: Optional[float] = None
    feedback: Optional[str] = None
    reviewed_by: Optional[Any] = None  # ObjectId of teacher
    reviewed_at: Optional[datetime] = None

    class Settings:
        name = "assignment_submissions"
        indexes = [("assignment_id",), ("student_id",), ("status",)]
