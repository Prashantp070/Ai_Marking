from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Any, Optional, List

class QuestionBankItem(Document):
    teacher_id: Any  # ObjectId reference to Teacher
    subject_id: Optional[str] = None
    question_text: str
    reference_answer: str
    reference_notes_text: Optional[str] = None
    acceptable_variations: List[str] = []
    tags: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_used_at: Optional[datetime] = None

    class Settings:
        name = "question_bank_items"
