"""Clean up transaction data, evaluations, question papers, and uploads."""
import asyncio
import sys
import shutil
from pathlib import Path

# Adjust path to import app modules
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import init_db
from app.models import (
    QuestionPaper,
    AnswerSheet,
    Answer,
    Question,
    EvaluationResult,
    PlagiarismReport,
    Batch,
    Notification,
    AuditLog,
    Subject,
    QuestionBankItem,
    AIProviderUsage,
    GradeDispute,
    SystemConfig,
    User,
    Teacher,
    Student,
    DemoRequest,
    Classroom
)

async def clean():
    print("Connecting to database...")
    await init_db()

    # 1. Clear evaluation records
    print("Clearing evaluation results...")
    await EvaluationResult.delete_all()

    # 2. Clear plagiarism matrices
    print("Clearing plagiarism reports...")
    await PlagiarismReport.delete_all()

    # 3. Clear batches
    print("Clearing batches...")
    await Batch.delete_all()

    # 3.1 Clear answer sheets, answers, and questions
    print("Clearing answer sheets, answers, and questions...")
    await AnswerSheet.delete_all()
    await Answer.delete_all()
    await Question.delete_all()

    # 4. Clear notifications
    print("Clearing notifications...")
    await Notification.delete_all()

    # 5. Clear audit logs
    print("Clearing system audit logs...")
    await AuditLog.delete_all()

    # 6. Clear question papers
    print("Clearing exam question papers & blueprints...")
    await QuestionPaper.delete_all()

    # 7. Clear subjects
    print("Clearing subjects list...")
    await Subject.delete_all()

    # 8. Clear question bank
    print("Clearing question bank library...")
    await QuestionBankItem.delete_all()

    # 9. Clear AI usage metrics logs
    print("Clearing AI provider usage metrics...")
    await AIProviderUsage.delete_all()

    # 10. Clear grade disputes
    print("Clearing grade disputes queue...")
    await GradeDispute.delete_all()

    # 11. Clear system config setting
    print("Clearing system global configuration settings...")
    await SystemConfig.delete_all()

    # 12. Clear users, teachers, students, and demo requests
    print("Clearing users, teachers, students, and demo requests...")
    await User.delete_all()
    await Teacher.delete_all()
    await Student.delete_all()
    await DemoRequest.delete_all()
    await Classroom.delete_all()

    # 8. Clear uploaded files on disk
    uploads_dir = Path(__file__).resolve().parents[1] / "uploads"
    if uploads_dir.exists():
        print(f"Cleaning local storage files in: {uploads_dir}")
        for item in uploads_dir.iterdir():
            try:
                if item.is_file():
                    item.unlink()
                elif item.is_dir():
                    shutil.rmtree(item)
            except Exception as e:
                print(f"Skipped deleting {item.name}: {e}")

    print("Cleanup completed successfully! All past data has been cleared.")

if __name__ == "__main__":
    asyncio.run(clean())
