import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["ai_evaluation"]
    
    paper_id_str = "6a8e8abde721c47855fb9adc" # ID from URL
    try:
        paper_id = ObjectId(paper_id_str)
        print(f"Valid ObjectId: {paper_id}")
    except Exception as e:
        print(f"Invalid ObjectId: {e}")
        
    paper = await db.question_papers.find_one({"_id": paper_id})
    print(f"Paper found: {paper}")
    
    if paper:
        questions = await db.questions.find({"paper_id": paper_id}).to_list(length=100)
        print(f"Questions found: {len(questions)}")
        
if __name__ == "__main__":
    asyncio.run(main())
