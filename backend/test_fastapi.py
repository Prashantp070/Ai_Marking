import asyncio
import httpx

async def test_endpoint():
    # Login to get token
    async with httpx.AsyncClient() as client:
        resp = await client.post("http://127.0.0.1:8000/api/auth/login", json={
            "email": "raj123@gmail.com",
            "password": "password123",
            "role": "teacher"
        })
        print(f"Login status: {resp.status_code}")
        
        if resp.status_code != 200:
            print("Failed to login via API:", resp.text)
            return
            
        token = resp.json()["access_token"]
            
        print(f"Token: {token[:20]}...")
        
        headers = {"Authorization": f"Bearer {token}"}
        paper_id = "6a8e8abde721c47855fb9adc"
        
        print(f"Fetching paper {paper_id}...")
        resp2 = await client.get(f"http://127.0.0.1:8000/api/teacher/question-papers/{paper_id}", headers=headers)
        print(f"Status: {resp2.status_code}")
        print(f"Response: {resp2.text}")

if __name__ == "__main__":
    asyncio.run(test_endpoint())
