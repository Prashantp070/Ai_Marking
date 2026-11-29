import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def main():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client.ai_evaluation
    # Find the class names
    classes = await db.classrooms.find().to_list(length=100)
    class_names = [c["class_name"] for c in classes]
    
    # Fix students class_id
    students = await db.students.find().to_list(length=1000)
    for s in students:
        student_id = s.get('student_id', '')
        # Try to find which class name fits
        for cname in class_names:
            expected_prefix = f"{cname}_".replace(" ", "_")
            if student_id.startswith(expected_prefix):
                await db.students.update_one({'_id': s['_id']}, {'$set': {'class_id': cname}})
                print(f'Fixed class_id to "{cname}" for {s.get("name")}')
                break

asyncio.run(main())
