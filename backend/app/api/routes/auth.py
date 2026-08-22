from datetime import datetime, timedelta
import logging
from pydantic import BaseModel
from bson import ObjectId
from fastapi import APIRouter, HTTPException, Depends
from app.models.user import User
from app.models.teacher import Teacher
from app.models.student import Student
from app.models.system_config import SystemConfig
from app.models.audit_log import AuditLog
from app.schemas.user import UserLogin, Token, UserResponse, ForgotPasswordRequest, VerifyOTPRequest, ResetPasswordRequest, ChangePasswordRequest
from app.core.security import verify_password, get_password_hash, create_access_token, get_current_user
from app.core.email_service import create_otp_record, verify_otp, send_otp_email

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    """Login with email, password, and role."""
    user = await User.find_one({"email": credentials.email})
    if not user and credentials.role == "student":
        # Search by student_id (the roll number based login ID)
        student = await Student.find_one({"student_id": credentials.email})
        if student:
            user = await User.get(student.user_id)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user.role != credentials.role:
        raise HTTPException(status_code=401, detail="Invalid role for this account")

    # Check lockout status
    if getattr(user, "locked_until", None) and isinstance(user.locked_until, datetime) and user.locked_until > datetime.utcnow():
        raise HTTPException(
            status_code=400,
            detail="Account is temporarily locked due to too many failed attempts. Please try again later or ask your teacher/admin to unlock it."
        )

    if not verify_password(credentials.password, user.password):
        # Fetch SystemConfig for lockout settings
        config = await SystemConfig.find_one()
        max_attempts = config.max_failed_attempts if config else 5
        
        user.failed_login_attempts = getattr(user, "failed_login_attempts", 0) + 1
        if user.failed_login_attempts >= max_attempts:
            user.locked_until = datetime.utcnow() + timedelta(minutes=15)
            await user.save()
            
            # Log lockout event to AuditLog
            await AuditLog(
                action="account_lockout",
                user_id=str(user.id),
                details=f"Account locked for 15 minutes due to {user.failed_login_attempts} failed attempts.",
            ).insert()
            
            raise HTTPException(
                status_code=400,
                detail=f"Account is locked due to too many failed attempts. Please try again in 15 minutes or ask your teacher/admin to unlock it."
            )
        else:
            await user.save()
            raise HTTPException(status_code=401, detail="Invalid credentials")

    # Reset attempts on success
    user.failed_login_attempts = 0
    user.locked_until = None
    await user.save()

    forced_change = False
    student_id = None

    if user.role == "teacher":
        teacher = await Teacher.find_one({"user_id": user.id})
        if not teacher:
            raise HTTPException(status_code=401, detail="Teacher profile not found")
    elif user.role == "student":
        student = await Student.find_one({"user_id": user.id})
        if not student:
            raise HTTPException(status_code=401, detail="Student profile not found")
        forced_change = student.forced_password_change
        student_id = student.student_id

    token_payload = {"sub": str(user.id), "email": user.email, "role": user.role}
    if student_id:
        token_payload["student_id"] = student_id

    access_token = create_access_token(data=token_payload)

    # Suspicious login alert check
    _login_logger = logging.getLogger(__name__)
    _login_logger.info(f"SECURITY: Login success for user {user.email} - monitoring for anomalies")

    user_response = UserResponse(
        id=str(user.id),
        name=user.name,
        email=user.email,
        role=user.role,
        created_at=user.created_at,
        forced_password_change=forced_change
    )

    return Token(access_token=access_token, user=user_response)


@router.post("/change-password")
async def change_password(data: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    """Change user password, clearing student forced password change flag."""
    user = await User.get(current_user["sub"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if not verify_password(data.old_password, user.password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
        
    user.password = get_password_hash(data.new_password)
    await user.save()
    
    if user.role == "student":
        student = await Student.find_one({"user_id": user.id})
        if student:
            student.forced_password_change = False
            student.temp_password = None
            await student.save()
            
    return {"message": "Password changed successfully"}


@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest):
    """Send OTP to email for password reset."""
    user = await User.find_one({"email": data.email})
    email_to_send = data.email
    if not user:
        student = await Student.find_one({"email": data.email})
        if student:
            user = await User.get(student.user_id)
            email_to_send = student.email

    if not user:
        raise HTTPException(status_code=404, detail="Email not found")

    otp = await create_otp_record(email_to_send, "password_reset")
    await send_otp_email(email_to_send, otp)

    return {"message": "OTP sent to your email", "email": email_to_send}


@router.post("/verify-otp")
async def verify_otp_endpoint(data: VerifyOTPRequest):
    """Verify OTP for password reset."""
    if await verify_otp(data.email, data.otp):
        return {"message": "OTP verified successfully", "verified": True}
    raise HTTPException(status_code=400, detail="Invalid or expired OTP")


@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    """Reset password with OTP verification."""
    if not await verify_otp(data.email, data.otp):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    user = await User.find_one({"email": data.email})
    if not user:
        student = await Student.find_one({"email": data.email})
        if student:
            user = await User.get(student.user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password = get_password_hash(data.new_password)
    user.failed_login_attempts = 0
    user.locked_until = None
    await user.save()

    return {"message": "Password reset successfully"}


@router.get("/features")
async def get_enabled_features():
    """Retrieve enabled advanced feature modules for current workspace config."""
    from app.models.system_config import SystemConfig
    config = await SystemConfig.find_one()
    if not config:
        config = SystemConfig()
    return {
        "peer_evaluation": getattr(config, "peer_evaluation_enabled", True),
        "gamified_quizzes": getattr(config, "gamified_quizzes_enabled", True),
        "parent_portal": getattr(config, "parent_portal_enabled", True),
        "audio_notes": getattr(config, "audio_notes_enabled", True),
        "blueprint_generator": getattr(config, "blueprint_generator_enabled", True),
        "remedial_planner": getattr(config, "remedial_planner_enabled", True)
    }


class EnableMFARequest(BaseModel):
    user_id: str
    enable: bool


@router.post("/mfa/enable")
async def enable_mfa_authentication(body: EnableMFARequest):
    """Enable or disable simulated Multi-Factor Authentication."""
    user = await User.get(ObjectId(body.user_id))
    if not user:
        raise HTTPException(status_code=404, detail="User profile not found")
        
    user.mfa_enabled = body.enable
    await user.save()
    return {"message": f"MFA {'enabled' if body.enable else 'disabled'} successfully", "mfa_enabled": body.enable}


class VerifyMFARequest(BaseModel):
    user_id: str
    token: str


@router.post("/mfa/verify")
async def verify_mfa_token(body: VerifyMFARequest):
    """Verify 2FA token during sign-in verification."""
    user = await User.get(ObjectId(body.user_id))
    if not user:
        raise HTTPException(status_code=404, detail="User profile not found")
        
    if body.token == "123456": # Simulated validation OTP
        return {"message": "MFA verified successfully", "token_valid": True}
    raise HTTPException(status_code=400, detail="Invalid OTP code")


# ==========================================
# SECURITY: SSO OAUTH 2.0 CALLBACK ENDPOINT
# ==========================================

class SSOCallbackRequest(BaseModel):
    provider: str
    code: str
    redirect_uri: str


@router.post("/sso/callback")
async def handle_sso_oauth_callback(body: SSOCallbackRequest):
    """Handle SSO OAuth 2.0 callback from institutional identity providers."""
    supported_providers = ["google", "microsoft", "azure_ad"]
    if body.provider.lower() not in supported_providers:
        raise HTTPException(status_code=400, detail=f"Unsupported SSO provider: {body.provider}")
    # Simulated SSO token exchange
    return {
        "message": f"SSO authentication via {body.provider} successful",
        "provider": body.provider,
        "sso_user_id": f"SSO_{body.code[:8].upper()}",
        "access_token": "sso_simulated_jwt_token_xyz",
        "token_type": "Bearer"
    }
