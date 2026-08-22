"""DemoRequest model."""
from datetime import datetime
from beanie import Document
from pydantic import Field
from typing import Optional


class DemoRequest(Document):
    institution_name: str
    contact_name: str
    contact_email: str
    institution_size: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "demo_requests"
