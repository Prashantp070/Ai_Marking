"""User model."""
from datetime import datetime
from typing import Optional

from beanie import Document, Indexed
from pydantic import Field


class User(Document):
    name: str
    email: Indexed(str, unique=True)
    password: str
    role: str  # admin, teacher, student, parent
    linked_student_ids: list[str] = Field(default_factory=list)  # student_ids linked to this parent
    institution_id: Optional[str] = None
    department_id: Optional[str] = None
    subject_ids: list[str] = Field(default_factory=list)
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None
    refresh_token_hash: Optional[str] = None
    two_factor_enabled: bool = False
    failed_login_attempts: int = 0
    locked_until: Optional[datetime] = None
    digest_day_of_week: str = "Sunday"
    warning_threshold: float = 50.0

    class Settings:
        name = "users"
        indexes = [("role",), ("is_active",)]


class OTPVerification(Document):
    email: Indexed(str)
    otp: str
    purpose: str = "password_reset"
    expires_at: datetime
    used: int = 0  # 0 = not used, 1 = used
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "otp_verifications"
