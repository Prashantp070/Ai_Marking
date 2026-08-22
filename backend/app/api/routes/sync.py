from fastapi import APIRouter
from pydantic import BaseModel
import time

router = APIRouter(prefix="/sync", tags=["Offline Sync"])

class SyncPayload(BaseModel):
    client_timestamp: float
    changes: list

@router.post("/push")
async def push_offline_changes(payload: SyncPayload):
    """Simulate receiving offline changes from the Desktop Client."""
    return {
        "status": "success",
        "message": f"Successfully merged {len(payload.changes)} offline changes.",
        "server_timestamp": time.time(),
        "conflicts_resolved": 0
    }

@router.get("/pull")
async def pull_remote_changes(last_sync: float):
    """Simulate sending updates back to the Desktop Client."""
    return {
        "status": "success",
        "server_timestamp": time.time(),
        "new_records": 12,
        "deleted_records": 0
    }
