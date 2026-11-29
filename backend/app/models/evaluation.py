"""Evaluation models."""
from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Any, Optional, List, Dict


class EvaluationSettings(Document):
    mode: str  # lenient, medium, strict
    reference_weight: float = 0.5
    similarity_weight: float = 0.5
    similarity_threshold: float = 0.65

    class Settings:
        name = "evaluation_settings"


class EvaluationResult(Document):
    student_name: str
    student_id: Optional[str] = None
    class_id: Optional[str] = None
    subject_id: Optional[str] = None
    publication_status: str = "draft"  # draft, published
    student_roll: Optional[str] = None
    paper_id: Any  # ObjectId reference to QuestionPaper
    exam_id: Optional[str] = None  # String copy/alias of paper_id
    answers: Dict[str, str]  # Map of Question ID to Student Answer Text
    similarity_scores: Dict[str, float]  # Map of Question ID to Similarity Score
    marks: Dict[str, float]  # Map of Question ID to Marks obtained
    obtained_marks: float = 0.0
    total_marks: float = 0.0  # Max total marks of the paper
    percentage: float = 0.0
    grade: str = "F"
    plagiarism_score: float = 0.0
    flagged_for_review: bool = False
    status: str = "completed"  # pending, completed, failed
    feedback: Optional[str] = None
    question_feedbacks: Dict[str, str] = Field(default_factory=dict)  # Map of Question ID to AI feedback
    confidence_level: str = "high"  # low, medium, high
    private_notes: Optional[str] = None
    annotations: Dict[str, List[Dict[str, Any]]] = Field(default_factory=dict)
    audio_feedbacks: Dict[str, str] = Field(default_factory=dict)  # Map of Question ID to audio clip URL
    moderation_status: Optional[str] = None
    moderation_notes: Optional[str] = None
    flag_follow_up: bool = False
    follow_up_reason: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "evaluation_results"
        indexes = [("paper_id",), ("student_name",), ("grade",), ("flagged_for_review",)]
