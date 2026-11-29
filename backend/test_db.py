import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["ai_evaluation"]
    
    print("Teachers:")
    async for t in db.teachers.find():
        print(f" - {t['_id']}: {t.get('email')}")
        
    print("\nQuestion Papers:")
    async for q in db.question_papers.find():
        print(f" - {q['_id']}: {q.get('subject')}, created_by={q.get('created_by')} (type: {type(q.get('created_by'))})")

if __name__ == "__main__":
    asyncio.run(main())
