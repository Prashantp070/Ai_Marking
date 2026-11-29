import asyncio
from bson import ObjectId
from app.models.teacher import Teacher
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

async def main():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    await init_beanie(database=client.ai_evaluation, document_models=[Teacher])
    
    user_id = "6a8e8415b760f3769880fcc7"
    
    try:
        t = await Teacher.find_one(Teacher.id == ObjectId(user_id))
        print(f"Teacher found: {t}")
    except Exception as e:
        print(f"Error finding teacher: {e}")

if __name__ == "__main__":
    asyncio.run(main())
