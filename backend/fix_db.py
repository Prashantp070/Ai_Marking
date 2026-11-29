import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def main():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client.ai_evaluation
    students = await db.students.find({'class_id': {'$exists': False}}).to_list(length=100)
    for s in students:
        student_id = s.get('student_id', '')
        roll = s.get('roll_number', '')
        if student_id.endswith('_' + roll):
            class_id = student_id[:-(len(roll)+1)]
            await db.students.update_one({'_id': s['_id']}, {'$set': {'class_id': class_id}})
            print(f'Updated {s["name"]} with class_id {class_id}')

asyncio.run(main())
