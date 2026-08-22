"""Digest service compiling periodic statistics for admins and teachers."""
import logging
from datetime import datetime, timedelta
from typing import List
from bson import ObjectId

from app.models.system_config import SystemConfig
from app.models.batch import Batch
from app.models.grade_dispute import GradeDispute
from app.models.ai_usage import AIProviderUsage
from app.models.plagiarism_report import PlagiarismReport
from app.models.teacher import Teacher
from app.models.question_paper import QuestionPaper
from app.models.evaluation import EvaluationResult
from app.services.notification_service import NotificationService

logger = logging.getLogger(__name__)


class DigestService:
    """Compiles weekly or daily digests and notifies administrators and teachers."""

    @staticmethod
    async def send_periodic_digests(frequency: str) -> None:
        """Runs periodic digest compilations if matches configured frequency."""
        config = await SystemConfig.find_one()
        if not config:
            config = SystemConfig()
            await config.insert()

        # Config center override or default to weekly
        configured_freq = config.digest_frequency or "weekly"
        if configured_freq != frequency:
            logger.info(f"Skipping {frequency} digest run: configured to {configured_freq}")
            return

        days = 1 if frequency == "daily" else 7
        start_time = datetime.utcnow() - timedelta(days=days)

        # 1. Compile Admin Digest
        recipients = config.digest_recipients or ["admin@demo.edu"]
        admin_body = await DigestService.compile_admin_digest_body(start_time, days)
        
        for email in recipients:
            await NotificationService.send_email(
                to_email=email,
                subject=f"System Configuration Center - {frequency.capitalize()} Digest",
                body=admin_body
            )

        # 2. Compile Teacher Digests
        teachers = await Teacher.find_all().to_list()
        for teacher in teachers:
            teacher_body = await DigestService.compile_teacher_digest_body(teacher, start_time)
            if teacher_body:
                await NotificationService.send_email(
                    to_email=teacher.email,
                    subject=f"Teacher Grading Assistant - {frequency.capitalize()} Digest Summary",
                    body=teacher_body
                )

        # 3. Compile Parent Digests based on custom schedule
        parents = []
        try:
            from app.models.user import User
            User.get_settings()
            parents = await User.find({"role": "parent"}).to_list()
        except Exception:
            pass

        for parent in parents:
            parent_day = getattr(parent, "digest_day_of_week", "Sunday")
            if frequency == "weekly":
                current_day = datetime.utcnow().strftime("%A")
                if parent_day.lower() != current_day.lower():
                    continue
            
            parent_body = await DigestService.compile_parent_digest_body(parent)
            if parent_body:
                await NotificationService.send_email(
                    to_email=parent.email,
                    subject="Student Academic Progress Update - Periodic Digest",
                    body=parent_body
                )

    @staticmethod
    async def compile_parent_digest_body(parent: User) -> str:
        """Helper to generate student progress overview for parent."""
        if not parent.linked_student_id:
            return ""
        
        from app.models.student import Student
        from app.models.term_result import TermResult
        from app.models.assignment_submission import AssignmentSubmission

        student = await Student.find_one({"student_id": parent.linked_student_id})
        if not student:
            return ""

        results = await TermResult.find({"student_id": student.student_id}).to_list()
        submissions = await AssignmentSubmission.find({"student_id": student.student_id}).to_list()

        warning_threshold = getattr(parent, "warning_threshold", 50.0)
        low_score_warnings = []
        
        results_str = ""
        for r in results:
            percentage = r.final_percentage or 0.0
            results_str += f"- {r.subject_id}: {percentage}% (Grade: {r.final_grade or 'N/A'})\n"
            if percentage < warning_threshold:
                low_score_warnings.append(f"{r.subject_id} ({percentage}%)")

        submission_str = ""
        for s in submissions[:5]:
            score = s.marks_obtained or 0.0
            max_m = s.max_marks or 100.0
            percentage = (score / max_m) * 100.0 if max_m else 0.0
            submission_str += f"- Assignment ID {s.assignment_id}: {score}/{max_m} ({s.status})\n"
            if s.status == "graded" and percentage < warning_threshold:
                low_score_warnings.append(f"Assignment {s.assignment_id} ({percentage}%)")

        warning_block = ""
        if low_score_warnings:
            warning_block = f"\n⚠️ WARNING: Student scores in the following subjects/assignments are below your threshold of {warning_threshold}%:\n"
            for w in low_score_warnings:
                warning_block += f"  - {w}\n"

        body = f"""Hello {parent.name},

Here is the periodic academic progress report digest for your student: {student.name} (Roll: {student.roll_number}, Class: {student.class_id}).

Academic Performance Overview:
{results_str or "No term result records found.\n"}
Recent Coursework Submissions:
{submission_str or "No recent assignment submissions.\n"}{warning_block}
Please log in to your Parent Portal to inspect evaluation details and teacher voice notes.

Regards,
Academic Oversight Portal
"""
        return body

    @staticmethod
    async def compile_admin_digest_body(start_time: datetime, days: int) -> str:
        """Helper to generate summary admin stats string."""
        # Batches count
        batches_count = await Batch.find({"created_at": {"$gte": start_time}}).count()

        # Disputes count
        open_disputes = await GradeDispute.find({"status": "open"}).count()
        aging_cutoff = datetime.utcnow() - timedelta(days=3)
        aging_disputes = await GradeDispute.find({
            "status": "open",
            "created_at": {"$lt": aging_cutoff}
        }).count()

        # Plagiarism flags
        plagiarism_flags = await PlagiarismReport.find({"created_at": {"$gte": start_time}}).count()

        # AI usages
        gemini_total = 0
        groq_total = 0
        local_total = 0
        
        usages = await AIProviderUsage.find_all().to_list()
        # Filter in memory for simplicity/robustness
        for u in usages:
            try:
                dt = datetime.strptime(u.date, "%Y-%m-%d")
                if dt >= start_time:
                    gemini_total += u.gemini_calls
                    groq_total += u.groq_calls
                    local_total += u.local_calls
            except Exception:
                pass

        body = f"""Hello Administrator,

Here is your periodic AI Answer Sheet Evaluation System performance summary for the last {days} days:

Summary Metrics:
- Batches Processed: {batches_count}
- New Plagiarism Alerts Raised: {plagiarism_flags}
- Active Open Disputes Queue: {open_disputes} ({aging_disputes} aging beyond 3 days)

AI Provider Call Distribution:
- Gemini Provider Calls: {gemini_total}
- Groq Provider Calls: {groq_total}
- Fallback/Local Similarity Evaluator: {local_total}

Please log in to the Admin Dashboard configuration panel to adjust grading policies or manage teacher licenses.

Regards,
AI Evaluation System Admin
"""
        return body

    @staticmethod
    async def compile_teacher_digest_body(teacher: Teacher, start_time: datetime) -> str:
        """Helper to generate teacher stats digest."""
        # Find exams created by this teacher
        papers = await QuestionPaper.find({"created_by": teacher.id}).to_list()
        paper_ids = [p.id for p in papers]

        if not paper_ids:
            return ""

        # Batches processed
        batches = await Batch.find({
            "exam_id": {"$in": [str(pid) for pid in paper_ids]},
            "created_at": {"$gte": start_time}
        }).count()

        # Open disputes needing attention
        open_disputes_count = 0
        all_open_disputes = await GradeDispute.find({"status": "open"}).to_list()
        for d in all_open_disputes:
            ev = await EvaluationResult.get(d.evaluation_id)
            if ev and ev.paper_id in paper_ids:
                open_disputes_count += 1

        # Incomplete grading sheets
        pending_sheets = 0
        for pid in paper_ids:
            pending_sheets += await EvaluationResult.find({
                "paper_id": pid,
                "status": "pending"
            }).count()

        body = f"""Hello {teacher.name},

Here is your periodic teaching grading summary:

Activity & Queue Status:
- New Batches Uploaded: {batches}
- Open Grade Disputes Needing Attention: {open_disputes_count}
- Pending Answer Sheets Awaiting Evaluation: {pending_sheets}

Please log in to the Teacher Dashboard review panel to grade dispute overrides or add new exam templates.

Regards,
Grading Assistant
"""
        return body


import asyncio
from app.core.celery_app import celery
from app.database import init_db

def run_async(coro):
    """Run an async coroutine synchronously, handling running loop context if needed."""
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    if loop.is_running():
        import nest_asyncio
        nest_asyncio.apply()
        return loop.run_until_complete(coro)
    else:
        return loop.run_until_complete(coro)


@celery.task(name="app.services.digest_service.send_daily_digest_task")
def send_daily_digest_task():
    """Runs daily system digest mailing."""
    logger.info("Triggered send_daily_digest_task")
    run_async(init_db())
    run_async(DigestService.send_periodic_digests("daily"))


@celery.task(name="app.services.digest_service.send_weekly_digest_task")
def send_weekly_digest_task():
    """Runs weekly system digest mailing."""
    logger.info("Triggered send_weekly_digest_task")
    run_async(init_db())
    run_async(DigestService.send_periodic_digests("weekly"))
