"""TermResult model."""
from datetime import datetime
from typing import Any, Optional, Dict
from beanie import Document, Indexed
from pydantic import Field


class TermResult(Document):
    student_id: Indexed(str)  # student login ID
    student_name: str
    roll_number: str
    class_id: Indexed(str)  # classroom name
    subject_id: Indexed(str)  # subject name or code
    grading_scheme: str  # "school" or "college"
    academic_year: str = "2026-27"
    marks: Dict[str, float] = Field(default_factory=dict)
    max_marks: Dict[str, float] = Field(default_factory=dict)
    final_percentage: Optional[float] = None
    final_grade: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "term_results"
        indexes = [("student_id",), ("class_id",), ("subject_id",)]
