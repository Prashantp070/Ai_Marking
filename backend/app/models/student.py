"""Student model."""
from beanie import Document, Indexed
from pydantic import Field
from typing import Any, Optional, Annotated


class Student(Document):
    user_id: Any  # ObjectId reference to User
    student_id: Annotated[str, Indexed(unique=True)]  # Permanent ID (e.g., STU001)
    name: str
    email: Annotated[str, Indexed(unique=True)]
    roll_number: Annotated[str, Indexed()]
    institution_id: Optional[str] = None
    class_id: Optional[str] = None
    forced_password_change: bool = True
    temp_password: Optional[str] = None

    class Settings:
        name = "students"
        indexes = [("student_id",), ("email",)]
