import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["ai_evaluation"]
    
    teachers = await db.teachers.find().to_list(length=10)
    for t in teachers:
        print(f"Teacher: {t.get('name')} | Email: {t.get('email')} | ID: {t['_id']}")
        
    papers = await db.question_papers.find().to_list(length=10)
    for p in papers:
        print(f"Paper: {p.get('exam_name')} | created_by: {p.get('created_by')} | ID: {p['_id']}")

if __name__ == "__main__":
    asyncio.run(main())
