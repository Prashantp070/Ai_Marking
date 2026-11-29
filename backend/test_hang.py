import asyncio
import httpx
from datetime import datetime, timedelta
from jose import jwt

# From app.config
SECRET_KEY = "change-me-in-production-use-openssl-rand-hex-32"
ALGORITHM = "HS256"

async def test_hang():
    # User.id for Raj from previous test
    user_id = "6a8e8415b760f3769880fcc6"
    
    payload = {
        "sub": user_id,
        "role": "teacher",
        "exp": datetime.utcnow() + timedelta(minutes=60)
    }
    
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    print(f"Generated Token: {token[:20]}...")
    
    paper_id = "6a8e8abde721c47855fb9adc"
    
    print("Testing endpoint...")
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            resp = await client.get(
                f"http://127.0.0.1:8000/api/teacher/question-papers/{paper_id}",
                headers={"Authorization": f"Bearer {token}"}
            )
            print(f"Status Code: {resp.status_code}")
            print(f"Response: {resp.text[:500]}")
        except Exception as e:
            print(f"Request failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_hang())
