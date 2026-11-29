import asyncio
from bson import ObjectId
from app.models.question_paper import QuestionPaper
from app.models.teacher import Teacher
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    await init_beanie(database=client.ai_evaluation, document_models=[QuestionPaper, Teacher])
    
    paper_id = "6a8e8abde721c47855fb9adc"
    teacher_id = ObjectId("6a8e8415b760f3769880fcc7")
    
    # Try the exact query from teacher.py
    qp1 = await QuestionPaper.find_one(QuestionPaper.id == ObjectId(paper_id), QuestionPaper.created_by == teacher_id)
    print(f"Query 1 (exact): {qp1}")
    
    qp2 = await QuestionPaper.find_one(QuestionPaper.id == ObjectId(paper_id))
    print(f"Query 2 (only paper_id): {qp2}")
    
    qp3 = await QuestionPaper.get(ObjectId(paper_id))
    print(f"Query 3 (get): {qp3}")

if __name__ == "__main__":
    asyncio.run(main())
