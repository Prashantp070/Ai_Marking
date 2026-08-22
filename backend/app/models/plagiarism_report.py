"""Plagiarism report model for evaluation results."""
from datetime import datetime
from typing import Any

from beanie import Document
from pydantic import Field


class PlagiarismReport(Document):
    """Stores peer and semantic similarity findings for an evaluation."""

    evaluation_id: str
    student_id: str
    exam_id: str
    overall_similarity: float = 0.0
    is_flagged: bool = False
    peer_matches: list[dict[str, Any]] = Field(default_factory=list)
    web_matches: list[dict[str, Any]] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "plagiarism_reports"
        indexes = [("evaluation_id",), ("is_flagged",)]
