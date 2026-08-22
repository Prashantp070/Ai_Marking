"""Student model."""
from beanie import Document, Indexed
from pydantic import Field
from typing import Any, Optional


class Student(Document):
    user_id: Any  # ObjectId reference to User
    student_id: Indexed(str, unique=True)  # Matched in evaluation results
    name: str
    email: Indexed(str, unique=True)
    class_id: str  # Linked class or section name
    roll_number: Indexed(str)
    institution_id: Optional[str] = None
    forced_password_change: bool = True
    temp_password: Optional[str] = None

    class Settings:
        name = "students"
        indexes = [("student_id",), ("email",), ("class_id",)]
