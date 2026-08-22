"""GracePolicy model."""
from datetime import datetime
from beanie import Document, Indexed
from pydantic import Field


class GracePolicy(Document):
    class_id: Indexed(str)  # classroom name link
    subject_id: Indexed(str)  # subject name or ID
    passing_threshold: float = 40.0
    max_grace_marks: float = 5.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "grace_policies"
        indexes = [("class_id",), ("subject_id",)]
