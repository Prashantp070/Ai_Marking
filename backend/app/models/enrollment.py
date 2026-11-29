"""Enrollment and Assignment models."""
from datetime import datetime
from typing import Any
from beanie import Document, Indexed
from pydantic import Field

class ClassStudentEnrollment(Document):
    student_id: Indexed(str)
    class_id: Indexed(str)
    subject_id: Indexed(str)
    enrolled_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "class_student_enrollments"
        indexes = [("student_id", "class_id", "subject_id")]

class TeacherClassAssignment(Document):
    teacher_id: Any  # ObjectId
    class_id: Indexed(str)
    subject_id: Indexed(str)
    assigned_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "teacher_class_assignments"
        indexes = [("teacher_id", "class_id", "subject_id")]
