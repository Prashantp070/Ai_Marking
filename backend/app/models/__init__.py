"""Database models."""
from .answer_sheet import Answer, AnswerSheet
from .audit_log import AuditLog
from .evaluation import EvaluationResult, EvaluationSettings
from .institution import Institution
from .plagiarism_report import PlagiarismReport
from .question_paper import Question, QuestionPaper
from .subject import Subject
from .teacher import Teacher
from .user import OTPVerification, User
from .batch import Batch
from .notification import Notification
from .question_bank import QuestionBankItem
from .ai_usage import AIProviderUsage
from .grade_dispute import GradeDispute
from .system_config import SystemConfig
from .student import Student
from .demo_request import DemoRequest
from .classroom import Classroom
from .announcement import Announcement
from .enrollment import ClassStudentEnrollment, TeacherClassAssignment

__all__ = [
    "User",
    "OTPVerification",
    "Institution",
    "Teacher",
    "Subject",
    "QuestionPaper",
    "Question",
    "AnswerSheet",
    "Answer",
    "EvaluationResult",
    "EvaluationSettings",
    "AuditLog",
    "PlagiarismReport",
    "Batch",
    "Notification",
    "QuestionBankItem",
    "AIProviderUsage",
    "GradeDispute",
    "SystemConfig",
    "Student",
    "DemoRequest",
    "Classroom",
    "Announcement",
    "TermResult",
    "ClassStudentEnrollment",
    "TeacherClassAssignment",
]
