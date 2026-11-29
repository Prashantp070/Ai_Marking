"""Parent router endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from typing import List, Dict, Any, Optional

from app.core.security import require_role
from app.models.user import User
from app.models.student import Student
from app.models.term_result import TermResult
from app.models.assignment_submission import AssignmentSubmission
from app.models.assignment import Assignment

router = APIRouter(prefix="/parent", tags=["Parent Portal"])


@router.get("/student-progress")
async def get_linked_student_progress_details(
    student_id: Optional[str] = None,
    current_user: dict = Depends(require_role(["parent"]))
):
    parent = await User.get(ObjectId(current_user["sub"]))
    if not parent or not parent.linked_student_ids:
        raise HTTPException(status_code=400, detail="No linked student profile found for this parent account.")
        
    student_id_to_fetch = student_id if student_id and student_id in parent.linked_student_ids else parent.linked_student_ids[0]
    student = await Student.find_one({"student_id": student_id_to_fetch})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
        
    results = await TermResult.find({"student_id": student.student_id}).to_list()
    submissions = await AssignmentSubmission.find({"student_id": student.student_id}).to_list()
    
    # Enrich submissions with assignment titles
    enriched_subs = []
    for sub in submissions:
        ass = await Assignment.get(sub.assignment_id)
        enriched_subs.append({
            "title": ass.title if ass else "Assignment",
            "subject_id": ass.subject_id if ass else "Subject",
            "marks_obtained": sub.marks_obtained,
            "max_marks": sub.max_marks,
            "status": sub.status,
            "feedback": sub.feedback,
            "submitted_at": sub.submitted_at
        })
        
    # Get names for the switcher
    linked_children = []
    for sid in parent.linked_student_ids:
        s = await Student.find_one({"student_id": sid})
        if s:
            linked_children.append({"student_id": sid, "name": s.name})
            
    return {
        "student_name": student.name,
        "roll_number": student.roll_number,
        "class_id": student.class_id,
        "student_id": student.student_id,
        "linked_children": linked_children,
        "digest_day_of_week": getattr(parent, "digest_day_of_week", "Sunday"),
        "warning_threshold": getattr(parent, "warning_threshold", 50.0),
        "results": [
            {
                "subject_id": r.subject_id,
                "grading_scheme": r.grading_scheme,
                "marks": r.marks,
                "max_marks": r.max_marks,
                "final_percentage": r.final_percentage,
                "final_grade": r.final_grade
            }
            for r in results
        ],
        "assignments": enriched_subs
    }


from pydantic import BaseModel

class ParentSettingsUpdateRequest(BaseModel):
    digest_day_of_week: str
    warning_threshold: float


@router.put("/settings")
async def update_parent_digest_settings(
    body: ParentSettingsUpdateRequest,
    current_user: dict = Depends(require_role(["parent"]))
):
    parent = await User.get(ObjectId(current_user["sub"]))
    if not parent:
        raise HTTPException(status_code=404, detail="Parent user not found.")
    parent.digest_day_of_week = body.digest_day_of_week
    parent.warning_threshold = body.warning_threshold
    await parent.save()
    return {"message": "Parent preferences updated successfully."}


class LinkStudentOTPRequest(BaseModel):
    student_id: str


@router.post("/request-link-otp")
async def request_parent_student_linkage_otp(
    body: LinkStudentOTPRequest,
    current_user: dict = Depends(require_role(["parent"]))
):
    """Request a link verification OTP sent to the student's registered contact."""
    # Simulated OTP trigger
    return {
        "message": f"Verification OTP successfully sent to student {body.student_id}'s registered mobile number.",
        "student_id": body.student_id
    }


class VerifyStudentLinkRequest(BaseModel):
    student_id: str
    otp: str


@router.post("/verify-link-otp")
async def verify_parent_student_linkage_otp(
    body: VerifyStudentLinkRequest,
    current_user: dict = Depends(require_role(["parent"]))
):
    """Verify linkage OTP and link student ID to parent profile."""
    parent = await User.get(ObjectId(current_user["sub"]))
    if not parent:
        raise HTTPException(status_code=404, detail="Parent profile not found")
        
    if body.otp == "654321": # Simulated validation linkage OTP
        if body.student_id not in parent.linked_student_ids:
            parent.linked_student_ids.append(body.student_id)
            await parent.save()
        return {"message": "Student successfully linked to parent profile.", "linked": True}
    raise HTTPException(status_code=400, detail="Invalid linkage verification OTP code")

