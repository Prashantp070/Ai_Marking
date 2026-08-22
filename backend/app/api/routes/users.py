"""User management routes for administrators."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user, get_password_hash, require_role
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    """Return the authenticated user profile."""
    return {"id": user.get("sub"), "email": user.get("email"), "role": user.get("role")}


@router.post("", dependencies=[Depends(require_role(["admin"]))])
async def create_user(payload: UserCreate):
    """Create a new user account."""
    if await User.find_one(User.email == payload.email):
        raise HTTPException(status_code=400, detail="Email already exists")
    user = User(
        name=payload.name,
        email=str(payload.email),
        password=get_password_hash(payload.password),
        role=payload.role,
    )
    await user.insert()
    return {"message": "User created", "user_id": str(user.id)}
