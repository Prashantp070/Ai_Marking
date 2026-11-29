"""Batch model for tracking bulk evaluation progress."""
from datetime import datetime
from typing import Optional
from beanie import Document
from pydantic import Field


class Batch(Document):
    """Tracks status and progress of a batch of answer sheets being processed."""

    exam_id: str
    teacher_id: str
    status: str = "queued"  # queued, processing, completed, failed
    total_count: int = 0
    processed_count: int = 0
    in_progress_count: int = 0
    failed_count: int = 0
    ocr_completed_count: int = 0
    current_step: str = "queued"  # queued, ocr, evaluation, plagiarism, completed, failed
    estimated_completion_time: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    error_message: Optional[str] = None

    class Settings:
        name = "batches"
        indexes = [("exam_id",), ("teacher_id",), ("status",)]
