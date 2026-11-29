import asyncio
from app.models.student import Student
from app.models.user import User
from app.database import init_db

async def run():
    await init_db()
    students = await Student.find_all().to_list()
    print("Total Students:", len(students))
    for s in students:
        print(f"Student: {s.name}, ID: {s.student_id}, Class: {s.class_id}")

asyncio.run(run())
