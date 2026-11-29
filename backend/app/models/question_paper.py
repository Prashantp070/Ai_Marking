"""Question paper and question models."""
from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Any, Optional, List, Dict


class QuestionPaper(Document):
    created_by: Any  # ObjectId reference to Teacher
    subject: str
    class_name: Optional[str] = None
    exam_name: str
    extracted_text: Optional[str] = None
    parent_visible: bool = True
    exam_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "question_papers"


class Question(Document):
    paper_id: Any  # ObjectId reference to QuestionPaper
    question_text: str
    marks: float
    reference_answer: Optional[str] = None
    reference_notes_text: Optional[str] = None
    reference_notes_files: List[Dict[str, str]] = []
    acceptable_variations: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "questions"
