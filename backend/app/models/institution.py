"""Institution model for multi-tenant and enterprise configuration."""
from datetime import datetime
from typing import Optional

from beanie import Document, Indexed
from pydantic import Field


class Institution(Document):
    """Represents an educational institution or tenant."""

    name: Indexed(str, unique=True)
    domain: Optional[str] = None
    admin_email: Optional[str] = None
    subscription_tier: str = "basic"
    max_users: int = 100
    max_evaluations_per_month: int = 5000
    enabled_features: list[str] = Field(default_factory=list)
    compliance_mode: str = "GDPR"
    data_residency: str = "local"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "institutions"
        indexes = [("name",), ("domain",)]
