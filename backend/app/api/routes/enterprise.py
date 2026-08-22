"""Enterprise-grade API routes for auth, analytics, plagiarism, user management, and batching."""
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr

from app.core.security import create_token_pair, get_current_user, get_password_hash, require_role, verify_password
from app.models.teacher import Teacher
from app.models.user import User
from app.schemas.user import UserResponse
from app.services.analytics_service import AnalyticsService
from app.services.audit_service import AuditService
from app.services.batch_service import BatchProcessingService
from app.services.plagiarism_service import PlagiarismDetectionService

router = APIRouter(prefix="/enterprise", tags=["Enterprise"])


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: str = "teacher"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserCreateRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "teacher"
    institution_id: Optional[str] = None


class BatchSubmissionRequest(BaseModel):
    items: list[dict[str, Any]]


@router.post("/auth/login")
async def enterprise_login(payload: LoginRequest, request: Request):
    """Login with enterprise-safe JWT issuance and audit logging."""
    user = await User.find_one(User.email == str(payload.email))
    if not user or not verify_password(payload.password, user.password):
        await AuditService.log_action(user_id=None, action="login_failed", resource_type="auth", request=request, status="failure")
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user.role != payload.role:
        raise HTTPException(status_code=401, detail="Invalid role")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    user.last_login = __import__("datetime").datetime.utcnow()
    await user.save()

    tokens = create_token_pair({"sub": str(user.id), "email": user.email, "role": user.role})
    await AuditService.log_action(user_id=str(user.id), action="login_success", resource_type="auth", request=request, status="success")
    return {
        **tokens,
        "user": UserResponse(
            id=str(user.id),
            name=user.name,
            email=user.email,
            role=user.role,
            created_at=user.created_at,
        ).model_dump(),
    }


@router.post("/auth/refresh")
async def enterprise_refresh(payload: RefreshRequest):
    """Refresh an access token using a valid refresh token."""
    from app.core.security import decode_token

    payload_data = decode_token(payload.refresh_token)
    if not payload_data or payload_data.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user = await User.get(payload_data.get("sub"))
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found")

    return create_token_pair({"sub": str(user.id), "email": user.email, "role": user.role})


@router.get("/auth/me")
async def get_current_user_profile(user: dict = Depends(get_current_user)):
    """Return the current authenticated user profile."""
    return {"id": user.get("sub"), "email": user.get("email"), "role": user.get("role")}


@router.post("/users", dependencies=[Depends(require_role(["admin"]))])
async def create_user(payload: UserCreateRequest):
    """Create a user account with enterprise defaults."""
    if await User.find_one(User.email == str(payload.email)):
        raise HTTPException(status_code=400, detail="Email already exists")

    user = User(
        name=payload.name,
        email=str(payload.email),
        password=get_password_hash(payload.password),
        role=payload.role,
        institution_id=payload.institution_id,
    )
    await user.insert()

    if payload.role == "teacher":
        await Teacher(
            user_id=user.id,
            name=payload.name,
            email=str(payload.email),
            subject="General",
            employee_id=f"T{user.id}",
        ).insert()

    return {"message": "User created", "user_id": str(user.id)}


@router.get("/analytics/class")
async def analytics_class(user: dict = Depends(require_role(["admin", "teacher"]))):
    """Return class-level analytics summary."""
    return await AnalyticsService.get_class_summary()


@router.post("/batch/process")
async def process_batch(payload: BatchSubmissionRequest, user: dict = Depends(require_role(["admin", "teacher"]))):
    """Process a batch of answer-sheet evaluations and return a lightweight progress-like summary."""
    result = await BatchProcessingService.process_batch(payload.items)
    return {
        "batch_id": "batch-demo-1",
        "status": result["status"],
        "processed": result["processed"],
        "results": result["results"],
    }


@router.get("/plagiarism/report/{evaluation_id}")
async def plagiarism_report(evaluation_id: str, user: dict = Depends(require_role(["admin", "teacher"]))):
    """Create and return plagiarism report for an evaluation."""
    report = await PlagiarismDetectionService.build_report(evaluation_id, student_id="unknown", exam_id="unknown")
    return report
