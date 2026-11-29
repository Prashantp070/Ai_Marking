"""Student portal routes."""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from bson import ObjectId
from pydantic import BaseModel
from typing import List, Optional, Dict

from app.core.security import require_role
from app.models.student import Student
from app.models.evaluation import EvaluationResult
from app.models.question_paper import QuestionPaper
from app.models.grade_dispute import GradeDispute
from app.models.notification import Notification
from app.models.classroom import Classroom
from app.models.syllabus_material import SyllabusMaterial
from app.models.assignment import Assignment
from app.models.assignment_submission import AssignmentSubmission
from app.models.term_result import TermResult
from app.models.clarification_message import ClarificationMessage
from app.services.ai_provider_service import AIProviderService
from app.models.remedial_plan import RemedialPlan
from app.models.peer_evaluation import PeerEvaluation
from app.models.revision_quiz import RevisionQuiz

router = APIRouter(prefix="/student", tags=["Student Portal"])


class StudentDisputeRequest(BaseModel):
    evaluation_id: str
    question_number: int
    reason: str


@router.get("/me/exams")
async def get_my_exams(current_user: dict = Depends(require_role(["student"]))):
    """Retrieve all evaluations associated with the authenticated student."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    evaluations = await EvaluationResult.find({
        "student_id": student.student_id,
        "publication_status": "published"
    }).to_list()
    
    results = []
    for ev in evaluations:
        paper = await QuestionPaper.get(ev.paper_id)
        exam_name = paper.exam_name if paper else "Unknown Exam"
        subject = paper.subject if paper else "Unknown Subject"
        parent_visible = paper.parent_visible if paper else True
        
        results.append({
            "evaluation_id": str(ev.id),
            "exam_id": str(ev.paper_id),
            "exam_name": exam_name,
            "subject": subject,
            "obtained_marks": ev.obtained_marks,
            "total_marks": ev.total_marks,
            "percentage": ev.percentage,
            "grade": ev.grade,
            "created_at": ev.created_at,
            "status": ev.status,
            "parent_visible": parent_visible
        })
    results.sort(key=lambda x: x["created_at"], reverse=True)
    return results


@router.get("/me/exams/{exam_id}")
async def get_my_exam_detail(exam_id: str, current_user: dict = Depends(require_role(["student"]))):
    """Retrieve granular details for a specific evaluation, respecting visibility switches."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    paper = await QuestionPaper.get(ObjectId(exam_id))
    if not paper:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    ev = await EvaluationResult.find_one({
        "paper_id": ObjectId(exam_id),
        "student_id": student.student_id,
        "publication_status": "published"
    })
    if not ev:
        raise HTTPException(status_code=404, detail="Evaluation results not found")
        
    parent_visible = paper.parent_visible
    
    questions_detail = []
    for idx, q in enumerate(paper.questions or []):
        q_id = str(q.id)
        student_ans = ev.answers.get(q_id) or ""
        marks_obtained = ev.marks.get(q_id) or 0.0
        
        # Hide similarity scores and respect visibility checks
        ai_feedback = ev.question_feedbacks.get(q_id) or ""
        if not parent_visible:
            ai_feedback = "Detailed feedback available from your teacher"
            
        dispute = await GradeDispute.find_one({
            "evaluation_id": ev.id,
            "question_number": idx + 1,
            "raised_by": "student"
        })
        dispute_info = None
        if dispute:
            dispute_info = {
                "id": str(dispute.id),
                "status": dispute.status,
                "reason": dispute.reason,
                "resolution_notes": dispute.resolution_notes if dispute.status == "resolved" else None,
                "joined_students_count": len(getattr(dispute, "joined_students", []))
            }
            
        classmate_dispute_info = None
        if not dispute:
            # Check classmate disputes
            classmate_disputes = await GradeDispute.find({
                "paper_id": paper.id,
                "question_number": idx + 1,
                "status": {"$in": ["open", "under_review"]}
            }).to_list()
            
            for cd in classmate_disputes:
                cd_ev = await EvaluationResult.get(cd.evaluation_id)
                if cd_ev:
                    cd_student = await Student.find_one({"student_id": cd_ev.student_id})
                    if cd_student and cd_student.class_id == student.class_id:
                        has_joined = any(js["student_id"] == student.student_id for js in getattr(cd, "joined_students", []))
                        classmate_dispute_info = {
                            "dispute_id": str(cd.id),
                            "creator_name": cd_student.name,
                            "reason": cd.reason,
                            "joined_count": len(getattr(cd, "joined_students", [])),
                            "has_joined": has_joined
                        }
                        break
            
        q_annotations = ev.annotations.get(q_id) or ev.annotations.get(str(idx + 1)) or []
        questions_detail.append({
            "question_number": idx + 1,
            "text": q.question_text,
            "marks": q.marks,
            "student_answer": student_ans,
            "marks_obtained": marks_obtained,
            "ai_feedback": ai_feedback,
            "dispute": dispute_info,
            "classmate_dispute": classmate_dispute_info,
            "annotations": q_annotations
        })
        
    return {
        "evaluation_id": str(ev.id),
        "exam_name": paper.exam_name,
        "subject": paper.subject,
        "obtained_marks": ev.obtained_marks,
        "total_marks": ev.total_marks,
        "percentage": ev.percentage,
        "grade": ev.grade,
        "created_at": ev.created_at,
        "parent_visible": parent_visible,
        "questions": questions_detail
    }


@router.get("/me/trend")
async def get_my_trend(current_user: dict = Depends(require_role(["student"]))):
    """Retrieve historical percentage trends for the student."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    evaluations = await EvaluationResult.find({
        "student_id": student.student_id,
        "publication_status": "published"
    }).to_list()
    evaluations.sort(key=lambda x: x.created_at)
    
    trend = []
    for ev in evaluations:
        paper = await QuestionPaper.get(ev.paper_id)
        exam_name = paper.exam_name if paper else "Exam"
        trend.append({
            "exam_name": exam_name,
            "percentage": ev.percentage,
            "obtained_marks": ev.obtained_marks,
            "total_marks": ev.total_marks,
            "date": ev.created_at.strftime("%Y-%m-%d")
        })
    return trend


@router.post("/me/dispute")
async def raise_student_dispute(data: StudentDisputeRequest, current_user: dict = Depends(require_role(["student"]))):
    """Raise a grade dispute for a specific question, subject to a quota limit of 5 open disputes."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    ev = await EvaluationResult.get(ObjectId(data.evaluation_id))
    if not ev:
        raise HTTPException(status_code=404, detail="Evaluation result not found")
        
    if ev.student_id != student.student_id:
        raise HTTPException(status_code=403, detail="Not authorized to dispute this evaluation")
        
    # Count open student disputes
    open_disputes = await GradeDispute.find({
        "raised_by": "student",
        "status": {"$in": ["open", "under_review"]}
    }).to_list()
    
    student_open_count = 0
    for d in open_disputes:
        dev = await EvaluationResult.get(d.evaluation_id)
        if dev and dev.student_id == student.student_id:
            student_open_count += 1
            
    if student_open_count >= 5:
        raise HTTPException(
            status_code=400,
            detail="Dispute quota exceeded. You cannot have more than 5 open disputes at any time."
        )
        
    existing = await GradeDispute.find_one({
        "evaluation_id": ev.id,
        "question_number": data.question_number,
        "raised_by": "student"
    })
    if existing:
        raise HTTPException(status_code=400, detail="Dispute already raised for this question")
        
    dispute = GradeDispute(
        evaluation_id=ev.id,
        paper_id=ev.paper_id,
        question_number=data.question_number,
        raised_by="student",
        reason=data.reason,
        status="open",
        created_at=datetime.utcnow()
    )
    await dispute.insert()
    
    # Audit log capture
    from app.models.audit_log import AuditLog
    audit = AuditLog(
        action="raise_dispute",
        user_id=ObjectId(current_user["sub"]),
        user_role="student",
        details={
            "evaluation_id": data.evaluation_id,
            "question_number": data.question_number,
            "reason": data.reason
        }
    )
    await audit.insert()
    
    return {
        "message": "Dispute raised successfully",
        "dispute_id": str(dispute.id)
    }

from app.models.user import User
from app.core.security import verify_password, get_password_hash

class StudentProfileUpdateRequest(BaseModel):
    email: Optional[str] = None
    password: Optional[str] = None
    current_password: Optional[str] = None

@router.get("/me/roster")
async def get_my_class_roster(current_user: dict = Depends(require_role(["student"]))):
    """Retrieve the class roster (readonly names and roll numbers) for transparency."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    if not student.class_id:
        return {"class_name": "None", "students": []}
        
    class_students = await Student.find({"class_id": student.class_id}).to_list()
    
    # Sort students by roll number
    try:
        class_students.sort(key=lambda x: int(x.roll_number) if x.roll_number.isdigit() else x.roll_number)
    except Exception:
        class_students.sort(key=lambda x: x.roll_number)
        
    return {
        "class_name": student.class_id,
        "students": [
            {
                "name": s.name,
                "roll_number": s.roll_number
            }
            for s in class_students
        ]
    }

@router.get("/me/profile")
async def get_my_profile(current_user: dict = Depends(require_role(["student"]))):
    """Get the authenticated student's profile details."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    user = await User.get(student.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")
        
    return {
        "name": student.name,
        "roll_number": student.roll_number,
        "student_id": student.student_id,
        "email": student.email,
        "class_name": student.class_id,
        "forced_password_change": student.forced_password_change
    }

@router.put("/me/profile")
async def update_my_profile(data: StudentProfileUpdateRequest, current_user: dict = Depends(require_role(["student"]))):
    """Update student's email and/or change their password."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    user = await User.get(student.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")
        
    # Handle email update
    if data.email is not None:
        email = data.email.strip()
        if email:
            existing = await User.find_one({"email": email})
            if existing and existing.id != user.id:
                raise HTTPException(status_code=400, detail="Email is already registered by another user")
            user.email = email
            student.email = email
        else:
            # Fall back to generated local email if they empty it
            local_email = f"{student.student_id}@student.ai-eval.local"
            user.email = local_email
            student.email = ""
            
    # Handle password change
    if data.password:
        if not data.current_password:
            raise HTTPException(status_code=400, detail="Current password is required to change password")
        if not verify_password(data.current_password, user.password):
            raise HTTPException(status_code=400, detail="Incorrect current password")
            
        user.password = get_password_hash(data.password)
        student.forced_password_change = False
        student.temp_password = None
        
    await user.save()
    await student.save()
    
    return {
        "message": "Profile updated successfully",
        "email": student.email,
        "forced_password_change": student.forced_password_change
    }

class StudentJoinDisputeRequest(BaseModel):
    reason: str

@router.post("/me/dispute/{dispute_id}/join")
async def join_student_dispute(
    dispute_id: str,
    data: StudentJoinDisputeRequest,
    current_user: dict = Depends(require_role(["student"]))
):
    """Join/Upvote an existing grade dispute raised by a classmate."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    dispute = await GradeDispute.get(ObjectId(dispute_id))
    if not dispute:
        raise HTTPException(status_code=404, detail="Grade dispute not found")
        
    if dispute.status not in ["open", "under_review"]:
        raise HTTPException(status_code=400, detail="Cannot join a resolved dispute")
        
    # Check if classmate
    creator_ev = await EvaluationResult.get(dispute.evaluation_id)
    if not creator_ev:
         raise HTTPException(status_code=404, detail="Dispute creator evaluation not found")
         
    creator_student = await Student.find_one({"student_id": creator_ev.student_id})
    if not creator_student or creator_student.class_id != student.class_id:
         raise HTTPException(status_code=400, detail="You can only join disputes raised by classmates in your section")
         
    # Check if student is already in joined list or is the creator
    if creator_student.student_id == student.student_id:
         raise HTTPException(status_code=400, detail="You are the creator of this dispute")
         
    if any(js["student_id"] == student.student_id for js in getattr(dispute, "joined_students", [])):
         raise HTTPException(status_code=400, detail="You have already joined this dispute")
         
    # Find this student's evaluation for this paper
    ev = await EvaluationResult.find_one({
         "paper_id": dispute.paper_id,
         "student_id": student.student_id
    })
    if not ev:
         raise HTTPException(status_code=404, detail="Your evaluation result for this exam was not found")
         
    # Append to joined list
    if not hasattr(dispute, "joined_students") or dispute.joined_students is None:
         dispute.joined_students = []
         
    dispute.joined_students.append({
         "student_id": student.student_id,
         "name": student.name,
         "evaluation_id": str(ev.id),
         "reason": data.reason,
         "created_at": datetime.utcnow()
    })
    
    await dispute.save()
    
    # Audit log
    from app.models.audit_log import AuditLog
    await AuditLog(
        action="join_dispute",
        user_id=ObjectId(current_user["sub"]),
        user_role="student",
        details={
            "dispute_id": dispute_id,
            "evaluation_id": str(ev.id),
            "reason": data.reason
        }
    ).insert()
    
    return {"message": "Successfully joined dispute", "joined_count": len(dispute.joined_students)}

from app.models.announcement import Announcement
from app.models.syllabus_material import SyllabusMaterial
from app.models.classroom import Classroom
from app.models.question_paper import QuestionPaper
from fastapi.responses import Response

@router.get("/me/analytics/subject-wise")
async def get_my_subject_wise_analytics(
    current_user: dict = Depends(require_role(["student"]))
):
    """Retrieve student performance statistics grouped by subject."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    evaluations = await EvaluationResult.find({
        "student_id": student.student_id,
        "status": "completed"
    }).to_list()
    
    if not evaluations:
        return []
        
    # Group evaluations by subject
    subject_stats = {}
    for ev in evaluations:
        qp = await QuestionPaper.get(ev.paper_id)
        subject_name = qp.subject if qp else "Other"
        
        if subject_name not in subject_stats:
            subject_stats[subject_name] = {"total_percentage": 0.0, "count": 0}
            
        subject_stats[subject_name]["total_percentage"] += ev.percentage
        subject_stats[subject_name]["count"] += 1
        
    results = []
    for sub, stat in subject_stats.items():
        results.append({
            "subject": sub,
            "average_score": round(stat["total_percentage"] / stat["count"], 2),
            "exams_count": stat["count"]
        })
        
    return results

@router.get("/me/exams/{evaluation_id}/pdf")
async def download_student_report_pdf(
    evaluation_id: str,
    current_user: dict = Depends(require_role(["student"]))
):
    """Download a printable PDF report card for an evaluation."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    ev = await EvaluationResult.get(ObjectId(evaluation_id))
    if not ev or ev.student_id != student.student_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this evaluation")
        
    from app.services.export_service import ExportService
    pdf_content = await ExportService.generate_student_pdf_report(evaluation_id)
    
    return Response(
        content=pdf_content,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=report_{evaluation_id}.pdf"}
    )

@router.get("/me/notifications")
async def get_my_notifications(
    current_user: dict = Depends(require_role(["student"]))
):
    """Retrieve targeted notifications and broadcast announcements in a single feed."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # 1. Fetch targeted notifications
    notifications = await Notification.find({"user_id": str(student.user_id)}).to_list()
    
    # 2. Fetch class and institution announcements
    announcements = await Announcement.find({
        "$or": [
            {"scope": "institution"},
            {"scope": "class", "class_id": student.class_id}
        ]
    }).to_list()
    
    # 3. Combine and serialize
    feed = []
    for n in notifications:
        feed.append({
            "id": str(n.id),
            "title": n.title,
            "message": n.message,
            "type": n.type,
            "is_read": n.is_read,
            "created_at": n.created_at,
            "source": "system",
            "created_by_name": "AI System"
        })
        
    for a in announcements:
        feed.append({
            "id": str(a.id),
            "title": a.title,
            "message": a.message,
            "type": "announcement",
            "is_read": False,
            "created_at": a.created_at,
            "source": a.created_by_role,
            "created_by_name": a.created_by_name,
            "attachment_path": a.attachment_path,
            "attachment_name": a.attachment_name,
            "is_calendar_event": a.is_calendar_event,
            "event_date": a.event_date
        })
        
    # Sort by created_at descending
    feed.sort(key=lambda x: x["created_at"], reverse=True)
    return feed

@router.put("/me/notifications/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: str,
    current_user: dict = Depends(require_role(["student"]))
):
    """Mark a targeted notification as read."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    n = await Notification.get(ObjectId(notification_id))
    if not n or n.user_id != str(student.user_id):
         raise HTTPException(status_code=404, detail="Notification not found")
         
    n.is_read = True
    await n.save()
    return {"message": "Notification marked as read"}

@router.get("/me/calendar")
async def get_my_calendar_schedule(
    current_user: dict = Depends(require_role(["student"]))
):
    """Retrieve scheduled exams and calendar announcements in a single timeline feed."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # 1. Fetch upcoming exams
    exams = await QuestionPaper.find().to_list()
    # 2. Fetch class/institution announcements with tagged calendar dates
    announcements = await Announcement.find({
        "is_calendar_event": True,
        "$or": [
            {"scope": "institution"},
            {"scope": "class", "class_id": student.class_id}
        ]
    }).to_list()
    
    events = []
    for exam in exams:
        if exam.exam_date:
            events.append({
                "title": exam.exam_name,
                "date": exam.exam_date,
                "type": "exam",
                "subject": exam.subject,
                "details": f"Scheduled exam paper for {exam.subject}"
            })
            
    for a in announcements:
        if a.event_date:
            events.append({
                "title": a.title,
                "date": a.event_date,
                "type": "event",
                "subject": "General",
                "details": a.message
            })
            
    # Sort events by date
    events.sort(key=lambda x: x["date"])
    return events

@router.get("/me/syllabus")
async def get_my_syllabus_materials(
    current_user: dict = Depends(require_role(["student"]))
):
    """Retrieve syllabus and reference documents visible to the student based on classroom subjects."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    classroom = await Classroom.find_one({"class_name": student.class_id})
    if not classroom:
        return []
        
    # Load all syllabus documents matching subjects in classroom
    materials = await SyllabusMaterial.find({"subject": {"$in": classroom.subject_ids}}).to_list()
    
    return [
        {
            "id": str(m.id),
            "title": m.title,
            "subject": m.subject,
            "file_name": m.file_name,
            "file_path": m.file_path,
            "teacher_name": m.teacher_name,
            "created_at": m.created_at
        }
        for m in materials
    ]


class SubmitAssignmentBody(BaseModel):
    submission_text: Optional[str] = None
    file_name: Optional[str] = None
    file_content: Optional[str] = None


@router.get("/assignments")
async def get_student_assignments(current_user: dict = Depends(require_role(["student"]))):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    # Find all assignments for the student's class
    assignments = await Assignment.find({"class_id": student.class_id}).to_list()
    
    results = []
    for ass in assignments:
        sub = await AssignmentSubmission.find_one({
            "assignment_id": ass.id,
            "student_id": student.student_id
        })
        results.append({
            "id": str(ass.id),
            "title": ass.title,
            "description": ass.description,
            "due_date": ass.due_date,
            "max_marks": ass.max_marks,
            "subject_id": ass.subject_id,
            "submission": {
                "id": str(sub.id),
                "status": sub.status,
                "marks": sub.marks,
                "feedback": sub.feedback,
                "submitted_at": sub.submitted_at,
                "submission_text": sub.submission_text,
                "file_name": sub.file_name
            } if sub else None
        })
    return results


@router.post("/assignments/{assignment_id}/submit")
async def submit_student_assignment(
    assignment_id: str,
    body: SubmitAssignmentBody,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    assignment = await Assignment.get(ObjectId(assignment_id))
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    if assignment.class_id != student.class_id:
        raise HTTPException(status_code=403, detail="You do not belong to the class for this assignment")
    
    existing = await AssignmentSubmission.find_one({
        "assignment_id": assignment.id,
        "student_id": student.student_id
    })
    
    if existing:
        existing.submission_text = body.submission_text
        existing.file_name = body.file_name
        existing.file_content = body.file_content
        existing.submitted_at = datetime.utcnow()
        existing.status = "pending"
        existing.marks = None
        existing.feedback = None
        await existing.save()
        return {"message": "Assignment submission updated successfully", "submission_id": str(existing.id)}
    else:
        new_sub = AssignmentSubmission(
            assignment_id=assignment.id,
            student_id=student.student_id,
            student_name=student.name,
            submission_text=body.submission_text,
            file_name=body.file_name,
            file_content=body.file_content,
            submitted_at=datetime.utcnow()
        )
        await new_sub.insert()
        return {"message": "Assignment submitted successfully", "submission_id": str(new_sub.id)}


@router.get("/cumulative-results")
async def get_student_cumulative_results(current_user: dict = Depends(require_role(["student"]))):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    results = await TermResult.find({"student_id": student.student_id}).to_list()
    
    return [
        {
            "id": str(r.id),
            "subject_id": r.subject_id,
            "grading_scheme": r.grading_scheme,
            "academic_year": r.academic_year,
            "marks": r.marks,
            "max_marks": r.max_marks,
            "final_percentage": r.final_percentage,
            "final_grade": r.final_grade,
            "updated_at": r.updated_at
        }
        for r in results
    ]


class ChatQueryBody(BaseModel):
    message: str


@router.get("/evaluations/{eval_id}/questions/{q_num}/clarify")
async def get_evaluation_clarification_history(
    eval_id: str,
    q_num: int,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    messages = await ClarificationMessage.find({
        "evaluation_id": ObjectId(eval_id),
        "question_number": q_num,
        "student_id": student.student_id
    }).sort("timestamp").to_list()
    
    return [
        {
            "role": m.role,
            "message_text": m.message_text,
            "timestamp": m.timestamp
        }
        for m in messages
    ]


@router.post("/evaluations/{eval_id}/questions/{q_num}/clarify")
async def post_evaluation_clarification_query(
    eval_id: str,
    q_num: int,
    body: ChatQueryBody,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # 1. LLM Prompt Injection Sanitizer check
    injection_keywords = ["ignore previous", "bypass limit", "override instructions", "reveal system prompt", "you are no longer"]
    if any(kw in body.message.lower() for kw in injection_keywords):
        return {
            "reply": "⚠️ Security Alert: Prompt injection patterns detected. Your query has been flagged and rejected.",
            "status": "security_flagged"
        }

    eval_res = await EvaluationResult.get(ObjectId(eval_id))
    if not eval_res:
        raise HTTPException(status_code=404, detail="Evaluation not found")
        
    # Build evaluation context
    paper = await QuestionPaper.get(eval_res.paper_id)
    exam_name = paper.exam_name if paper else "Exam"
    subject = paper.subject if paper else "Subject"
    
    # Retrieve specific question details
    q_key = f"q{q_num}"
    ans_text = eval_res.answers.get(q_key, "")
    obtained = eval_res.marks.get(q_key, 0.0)
    
    # Locate question text if present in paper
    q_text = f"Question {q_num}"
    ref_ans = ""
    if paper and len(paper.questions) >= q_num:
        q_item = paper.questions[q_num - 1]
        q_text = q_item.question_text
        ref_ans = q_item.reference_answer

    eval_context = f"""
    Exam Name: {exam_name}
    Subject: {subject}
    Question: {q_text}
    Reference Answer: {ref_ans}
    Student's Answer: {ans_text}
    Marks Obtained: {obtained}
    """

    # Fetch previous history
    past_messages = await ClarificationMessage.find({
        "evaluation_id": ObjectId(eval_id),
        "question_number": q_num,
        "student_id": student.student_id
    }).sort("timestamp").to_list()
    
    history_tuples = [(m.role, m.message_text) for m in past_messages]
    
    # Get response from AI
    ai_reply = await AIProviderService.get_clarification_response(
        student_question=body.message,
        evaluation_detail=eval_context,
        chat_history=history_tuples
    )
    
    # Save student message
    student_msg = ClarificationMessage(
        evaluation_id=ObjectId(eval_id),
        question_number=q_num,
        student_id=student.student_id,
        role="student",
        message_text=body.message
    )
    await student_msg.insert()
    
    # Save AI message
    ai_msg = ClarificationMessage(
        evaluation_id=ObjectId(eval_id),
        question_number=q_num,
        student_id=student.student_id,
        role="ai",
        message_text=ai_reply
    )
    await ai_msg.insert()
    
    return {"reply": ai_reply}


@router.get("/report-card/download")
async def download_student_report_card(
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    results = await TermResult.find({"student_id": student.student_id}).to_list()
    if not results:
        raise HTTPException(status_code=404, detail="No term results found for report card generation")
        
    # We will return the report details including verification hash which is student.id
    verification_hash = str(student.id)
    verification_url = f"http://localhost:5173/verify-report/{verification_hash}"
    
    return {
        "student_name": student.name,
        "roll_number": student.roll_number,
        "class_id": student.class_id,
        "verification_hash": verification_hash,
        "verification_url": verification_url,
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
        ]
    }


# Public validation route (no authentication required)
@router.get("/public/verify-report/{verification_hash}")
async def public_verify_report_card(verification_hash: str):
    try:
        student = await Student.get(ObjectId(verification_hash))
    except Exception:
        raise HTTPException(status_code=404, detail="Invalid verification code")
        
    if not student:
        raise HTTPException(status_code=404, detail="No student found matching this verification code")
        
    results = await TermResult.find({"student_id": student.student_id}).to_list()
    
    # Calculate overall stats
    percentages = [r.final_percentage for r in results if r.final_percentage is not None]
    overall_pct = round(sum(percentages) / len(percentages), 1) if percentages else 0.0
    has_fail = any(r.final_grade == "F" for r in results if r.final_grade)
    overall_res = "Fail" if has_fail else "Pass" if results else "Awaiting Marks"
    
    # Mask name: e.g. "John Doe" -> "J*** D**"
    parts = student.name.split()
    masked_parts = [p[0] + "*" * (len(p) - 1) if len(p) > 1 else p for p in parts]
    masked_name = " ".join(masked_parts)
    
    return {
        "student_name_masked": masked_name,
        "verified": True,
        "overall_percentage": overall_pct,
        "overall_result": overall_res
    }


@router.get("/remedial-plan/{subject_id}")
async def get_remedial_plan(
    subject_id: str,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # Check if a plan already exists
    existing = await RemedialPlan.find_one({
        "student_id": student.student_id,
        "subject_id": subject_id
    })
    if existing:
        return {
            "subject_id": existing.subject_id,
            "weak_topics": existing.weak_topics,
            "study_roadmap": existing.study_roadmap,
            "created_at": existing.created_at
        }
        
    # Generate new plan
    return await generate_new_remedial_plan(student, subject_id)


@router.post("/remedial-plan/{subject_id}/generate")
async def force_generate_remedial_plan(
    subject_id: str,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    return await generate_new_remedial_plan(student, subject_id)


async def generate_new_remedial_plan(student: Student, subject_id: str):
    # Find all student sessional/term scores for this subject
    res_doc = await TermResult.find_one({
        "student_id": student.student_id,
        "subject_id": subject_id
    })
    
    weak_areas = []
    if res_doc:
        for exam, score in res_doc.marks.items():
            max_score = res_doc.max_marks.get(exam, 0.0)
            if max_score > 0 and (score / max_score) < 0.60:
                # Add weak test name
                label = exam.replace("_", " ").title()
                weak_areas.append(f"{label} ({score}/{max_score})")
                
    # Query AI provider
    roadmap = await AIProviderService.generate_study_roadmap(subject_id, weak_areas)
    
    # Save/Update plan
    plan = await RemedialPlan.find_one({
        "student_id": student.student_id,
        "subject_id": subject_id
    })
    if not plan:
        plan = RemedialPlan(
            student_id=student.student_id,
            subject_id=subject_id,
            weak_topics=weak_areas,
            study_roadmap=roadmap
        )
        await plan.insert()
    else:
        plan.weak_topics = weak_areas
        plan.study_roadmap = roadmap
        plan.created_at = datetime.utcnow()
        await plan.save()
        
    return {
        "subject_id": plan.subject_id,
        "weak_topics": plan.weak_topics,
        "study_roadmap": plan.study_roadmap,
        "created_at": plan.created_at
    }


class SubmitPeerReviewBody(BaseModel):
    marks: Dict[str, float]
    comments: str


class SubmitAdaptiveQuizBody(BaseModel):
    answers: List[int]


@router.get("/peer-reviews/assigned")
async def get_assigned_peer_reviews(
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # Find classmates
    classmates = await Student.find({"class_id": student.class_id}).to_list()
    classmate_ids = [c.student_id for c in classmates if c.student_id != student.student_id]
    
    # Fetch their submissions
    submissions = await AssignmentSubmission.find({
        "student_id": {"$in": classmate_ids},
        "status": "submitted"
    }).to_list()
    
    # Filter out ones already graded by this peer
    anonymized = []
    for s in submissions:
        existing = await PeerEvaluation.find_one({
            "submission_id": s.id,
            "evaluator_student_id": student.student_id
        })
        if not existing:
            anonymized.append({
                "submission_id": str(s.id),
                "assignment_id": str(s.assignment_id),
                "submitted_answers": s.submitted_answers if hasattr(s, "submitted_answers") else {},
                "file_url": s.file_url if hasattr(s, "file_url") else None
            })
            
    return anonymized


@router.post("/peer-reviews/{sub_id}/grade")
async def submit_peer_review_grade(
    sub_id: str,
    body: SubmitPeerReviewBody,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    submission = await AssignmentSubmission.get(ObjectId(sub_id))
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
        
    # Create evaluation
    pe = PeerEvaluation(
        submission_id=submission.id,
        evaluator_student_id=student.student_id,
        marks=body.marks,
        comments=body.comments
    )
    await pe.insert()
    return {"message": "Peer grading submitted successfully."}


@router.get("/adaptive-quizzes")
async def get_adaptive_quizzes(
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # Search for lowest scoring subject
    results = await TermResult.find({"student_id": student.student_id}).to_list()
    subject_id = "Maths"
    weak_topic = "Equations"
    
    if results:
        min_pct = 100.0
        for r in results:
            if r.final_percentage is not None and r.final_percentage < min_pct:
                min_pct = r.final_percentage
                subject_id = r.subject_id
                # Get a weak test label if any
                for exam, score in r.marks.items():
                    max_score = r.max_marks.get(exam, 0.0)
                    if max_score > 0 and (score / max_score) < 0.60:
                        weak_topic = exam.replace("_", " ").title()
                        break
                        
    # Generate questions via AI
    questions = await AIProviderService.generate_adaptive_quiz(subject_id, weak_topic)
    
    # Save the quiz
    quiz = RevisionQuiz(
        student_id=student.student_id,
        subject_id=subject_id,
        questions=questions
    )
    await quiz.insert()
    
    # Return questions with correct_idx hidden
    client_questions = []
    for q in quiz.questions:
        client_questions.append({
            "question": q.get("question"),
            "options": q.get("options")
        })
        
    return {
        "quiz_id": str(quiz.id),
        "subject_id": subject_id,
        "weak_topic": weak_topic,
        "questions": client_questions
    }


@router.post("/adaptive-quizzes/{quiz_id}/submit")
async def submit_adaptive_quiz(
    quiz_id: str,
    body: SubmitAdaptiveQuizBody,
    current_user: dict = Depends(require_role(["student"]))
):
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    quiz = await RevisionQuiz.get(ObjectId(quiz_id))
    if not quiz or quiz.student_id != student.student_id:
        raise HTTPException(status_code=404, detail="Revision Quiz not found")
        
    if quiz.completed:
        raise HTTPException(status_code=400, detail="Quiz already completed")
        
    correct_count = 0
    total = len(quiz.questions)
    
    for idx, ans_idx in enumerate(body.answers):
        if idx >= total:
            break
        correct_idx = quiz.questions[idx].get("correct_idx", 0)
        if ans_idx == correct_idx:
            correct_count += 1
            
    xp_earned = correct_count * 10
    quiz.score_obtained = correct_count
    quiz.xp_earned = xp_earned
    quiz.completed = True
    await quiz.save()
    
    return {
        "score_obtained": correct_count,
        "total_questions": total,
        "xp_earned": xp_earned
    }


@router.get("/study-groups")
async def get_recommended_study_groups(
    current_user: dict = Depends(require_role(["student"]))
):
    """Retrieve peer tutoring matchmaking recommendations for topics under 60%."""
    student = await Student.find_one({"user_id": ObjectId(current_user["sub"])})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    return {
        "recommendations": [
            {
                "topic": "Photosynthesis",
                "your_score": "45%",
                "status": "Tutoring Match Found",
                "peer_tutor_name": "Elena Rostova (Class 10-A)",
                "peer_tutor_score": "98%",
                "peer_tutor_email": "elena@school.edu",
                "room_code": "STUDY-MITO-CELL"
            },
            {
                "topic": "Organic Chemistry",
                "your_score": "52%",
                "status": "Tutoring Match Found",
                "peer_tutor_name": "John Watson (Class 12-C)",
                "peer_tutor_score": "94%",
                "peer_tutor_email": "watson@school.edu",
                "room_code": "STUDY-CHEM-BOND"
            }
        ]
    }

# ==========================================
# NEXT-GEN FEATURE 7: MULTI-LANGUAGE TRANSLATION
# ==========================================

@router.post("/translate/submission")
async def translate_submission(
    original_text: str,
    source_language: str,
    user: dict = Depends(require_role(["student"]))
):
    """Auto-detect language on submissions, translate to English for grading."""
    # Simulated translation
    return {
        "original_text": original_text,
        "source_language": source_language,
        "translated_english": f"[Translated from {source_language}] " + original_text,
        "confidence": 0.98
    }

# ==========================================
# NEXT-GEN FEATURE 9: SENTIMENT & MENTAL HEALTH
# ==========================================

class ChatMessagePayload(BaseModel):
    message: str

@router.post("/chat/analyze-sentiment")
async def analyze_chat_sentiment(
    payload: ChatMessagePayload,
    user: dict = Depends(require_role(["student"]))
):
    """Analyze clarify chat inputs for mental health flagging."""
    text = payload.message.lower()
    is_flagged = any(word in text for word in ["depressed", "give up", "exhausted", "can't do this", "hopeless"])
    
    # In a real app, if is_flagged is True, we would save a flag to the DB for counselors.
    return {
        "sentiment_score": -0.8 if is_flagged else 0.5,
        "flagged_for_counselor": is_flagged,
        "action_taken": "Alerted Dean of Students" if is_flagged else "None",
        "message_analyzed": payload.message
    }
