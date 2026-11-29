import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["ai_evaluation"]
    
    paper_id = ObjectId("6a8e8abde721c47855fb9adc")
    questions = await db.questions.find({"paper_id": paper_id}).to_list(length=100)
    
    for i, q in enumerate(questions):
        print(f"Q{i}: id={q.get('_id')}, text={q.get('question_text')[:20]}..., marks={q.get('marks')} (type: {type(q.get('marks'))})")
        print(f"  ref_ans type: {type(q.get('reference_answer'))}")
        print(f"  notes type: {type(q.get('reference_notes_text'))}")

if __name__ == "__main__":
    asyncio.run(main())
