import asyncio
from app.models.student import Student
from app.models.evaluation import EvaluationResult
from app.models.answer_sheet import AnswerSheet
from app.database import init_db

async def run_migration():
    print("Starting Student Migration...")
    await init_db()
    students = await Student.find_all().to_list()
    count = 0
    for idx, student in enumerate(students):
        if not student.student_id or not student.student_id.startswith("STU"):
            old_id = student.student_id
            new_id = f"STU{str(idx + 1).zfill(6)}"
            student.student_id = new_id
            await student.save()
            print(f"Migrated Student {student.name}: {old_id} -> {new_id}")
            
            # Migrate related EvaluationResults
            evals = await EvaluationResult.find(EvaluationResult.student_id == old_id).to_list()
            for ev in evals:
                ev.student_id = new_id
                await ev.save()
            
            # Migrate related AnswerSheets if they have student_id
            sheets = await AnswerSheet.find(AnswerSheet.student_id == old_id).to_list()
            for sh in sheets:
                sh.student_id = new_id
                await sh.save()
            count += 1
            
    print(f"Migration completed! Migrated {count} students.")

if __name__ == "__main__":
    asyncio.run(run_migration())
