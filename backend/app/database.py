"""MongoDB configuration with Beanie ODM."""
from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient

from .config import get_settings
from .models.answer_sheet import Answer, AnswerSheet
from .models.audit_log import AuditLog
from .models.evaluation import EvaluationResult, EvaluationSettings
from .models.institution import Institution
from .models.plagiarism_report import PlagiarismReport
from .models.question_paper import Question, QuestionPaper
from .models.subject import Subject
from .models.teacher import Teacher
from .models.user import OTPVerification, User
from .models.batch import Batch
from .models.notification import Notification
from .models.question_bank import QuestionBankItem
from .models.ai_usage import AIProviderUsage
from .models.grade_dispute import GradeDispute
from .models.system_config import SystemConfig
from .models.student import Student
from .models.demo_request import DemoRequest
from .models.classroom import Classroom
from .models.announcement import Announcement
from .models.syllabus_material import SyllabusMaterial
from .models.feedback_template import FeedbackTemplate
from .models.second_opinion import SecondOpinionRequest
from .models.assignment import Assignment
from .models.assignment_submission import AssignmentSubmission
from .models.term_result import TermResult
from .models.clarification_message import ClarificationMessage
from .models.grace_policy import GracePolicy
from .models.remedial_plan import RemedialPlan
from .models.peer_evaluation import PeerEvaluation
from .models.exam_blueprint import ExamBlueprint
from .models.revision_quiz import RevisionQuiz

settings = get_settings()
client: AsyncIOMotorClient | None = None


async def init_db():
    """Initialize MongoDB connection and Beanie document models."""
    global client
    if client is None:
        client = AsyncIOMotorClient(settings.MONGODB_URL, maxPoolSize=50)
    await init_beanie(
        database=client[settings.MONGODB_DB_NAME],
        document_models=[
            User,
            OTPVerification,
            Institution,
            Teacher,
            Subject,
            QuestionPaper,
            Question,
            AnswerSheet,
            Answer,
            EvaluationResult,
            EvaluationSettings,
            AuditLog,
            PlagiarismReport,
            Batch,
            Notification,
            QuestionBankItem,
            AIProviderUsage,
            GradeDispute,
            SystemConfig,
            Student,
            DemoRequest,
            Classroom,
            Announcement,
            SyllabusMaterial,
            FeedbackTemplate,
            SecondOpinionRequest,
            Assignment,
            AssignmentSubmission,
            TermResult,
            ClarificationMessage,
            GracePolicy,
            RemedialPlan,
            PeerEvaluation,
            ExamBlueprint,
            RevisionQuiz,
        ],
    )
