"""Initialize database with admin user and seed data."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.security import get_password_hash
from app.database import init_db
from app.models import EvaluationSettings, Institution, Teacher, User, Student


async def seed():
    """Create tables and seed."""
    await init_db()

    institution = await Institution.find_one({"name": "Demo Institution"})
    if not institution:
        institution = Institution(
            name="Demo Institution",
            domain="demo.edu",
            admin_email="admin@demo.edu",
            subscription_tier="enterprise",
            enabled_features=["rbac", "audit_logs", "analytics"],
        )
        await institution.insert()
        print("Created institution: Demo Institution")

    if not await User.find_one({"email": "admin@demo.edu"}):
        admin = User(
            name="Admin",
            email="admin@demo.edu",
            password=get_password_hash("Admin@123"),
            role="admin",
            institution_id=str(institution.id) if "institution" in locals() else None,
        )
        await admin.insert()
        print("Created admin user: admin@demo.edu / Admin@123")

    if not await User.find_one({"email": "teacher@demo.edu"}):
        teacher_user = User(
            name="Demo Teacher",
            email="teacher@demo.edu",
            password=get_password_hash("Teacher@123"),
            role="teacher",
            institution_id=str(institution.id) if "institution" in locals() else None,
        )
        await teacher_user.insert()
        teacher = Teacher(
            user_id=teacher_user.id,
            name="Demo Teacher",
            email="teacher@demo.edu",
            subject="Mathematics",
            employee_id="T001",
        )
        await teacher.insert()
        print("Created teacher user: teacher@demo.edu / Teacher@123")

    if not await User.find_one({"email": "student@demo.edu"}):
        student_user = User(
            name="Demo Student",
            email="student@demo.edu",
            password=get_password_hash("Student@123"),
            role="student",
            institution_id=str(institution.id) if "institution" in locals() else None,
        )
        await student_user.insert()
        student = Student(
            user_id=student_user.id,
            name="Demo Student",
            email="student@demo.edu",
            student_id="S001",
            roll_number="101",
            class_id="Class 10-A",
            forced_password_change=False
        )
        await student.insert()
        print("Created student user: student@demo.edu / Student@123")

    if not await User.find_one({"email": "parent@demo.edu"}):
        parent_user = User(
            name="Demo Parent",
            email="parent@demo.edu",
            password=get_password_hash("Parent@123"),
            role="parent",
            institution_id=str(institution.id) if "institution" in locals() else None,
        )
        await parent_user.insert()
        print("Created parent user: parent@demo.edu / Parent@123")

    if await EvaluationSettings.count() == 0:
        for mode, threshold in [("lenient", 0.6), ("medium", 0.75), ("strict", 0.9)]:
            await EvaluationSettings(
                mode=mode,
                reference_weight=0.5,
                similarity_weight=0.5,
                similarity_threshold=threshold,
            ).insert()
        print("Created evaluation settings")


if __name__ == "__main__":
    asyncio.run(seed())
    print("Database initialized successfully")
