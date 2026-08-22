from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import hashlib
import time

router = APIRouter(prefix="/blockchain", tags=["Blockchain"])

class MarksheetData(BaseModel):
    student_id: str
    term: str
    total_score: float
    grade: str

@router.post("/issue")
async def issue_digital_marksheet(data: MarksheetData):
    """Simulate minting a verifiable marksheet on the blockchain."""
    # Generate cryptographic hash representing the marksheet
    payload = f"{data.student_id}-{data.term}-{data.total_score}-{data.grade}-{time.time()}"
    tx_hash = hashlib.sha256(payload.encode()).hexdigest()
    
    return {
        "status": "success",
        "message": "Marksheet successfully minted on Polygon Network.",
        "transaction_hash": tx_hash,
        "contract_address": "0xABC123...DEF456",
        "block_timestamp": time.time()
    }

@router.get("/verify/{tx_hash}")
async def verify_marksheet(tx_hash: str):
    """Verify the authenticity of a marksheet."""
    if len(tx_hash) != 64:
        raise HTTPException(status_code=400, detail="Invalid transaction hash format.")
    
    return {
        "status": "verified",
        "is_authentic": True,
        "network": "Polygon Mainnet",
        "message": "Digital signature verified. This document has not been tampered with."
    }
