"""Evaluation routes for batch uploads, progress tracking, and grade adjustment."""
from __future__ import annotations
from datetime import datetime
from typing import Any, List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from bson import ObjectId

from app.core.security import require_role
from app.models.evaluation import EvaluationResult
from app.models.question_paper import Question, QuestionPaper
from app.models.batch import Batch
from app.utils.file_utils import ALLOWED_EXTENSIONS, get_student_name_from_filename, save_upload_file
from app.services.batch_processing_service import process_answer_sheet_batch_task
from app.services.ai_evaluation_service import calculate_grade

router = APIRouter(prefix="/evaluations", tags=["Evaluations"])


@router.post("/upload-batch")
async def upload_batch(
    exam_id: str = Form(...),
    grading_level: str = Form("medium"),
    files: list[UploadFile] = File(...),
    user: dict = Depends(require_role(["admin", "teacher"])),
):
    """Upload answer sheets for async evaluation and return a batch tracking summary."""
    paper = await QuestionPaper.get(exam_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = await Question.find(Question.paper_id == paper.id).to_list()
    if not questions:
        raise HTTPException(status_code=400, detail="No questions found for this exam")

    # 1. Create Batch tracking document
    batch = Batch(
        exam_id=exam_id,
        teacher_id=str(user["sub"]),
        status="queued",
        total_count=0,
        current_step="queued"
    )
    await batch.insert()

    files_data: list[dict[str, str]] = []
    
    # 2. Save files and gather info
    for file in files:
        if not file.filename:
            continue
        suffix = f".{file.filename.split('.')[-1].lower()}"
        if suffix not in ALLOWED_EXTENSIONS:
            continue

        try:
            storage_path, _ = await save_upload_file(file, "batches", str(batch.id))
            files_data.append({
                "local_path": storage_path,
                "filename": file.filename,
                "student_name": get_student_name_from_filename(file.filename)
            })
        except Exception as e:
            # Skip invalid files but log error
            continue

    if not files_data:
        await batch.delete()
        raise HTTPException(status_code=400, detail="No valid files uploaded.")

    # Update total count
    batch.total_count = len(files_data)
    await batch.save()

    # 3. Dispatch Celery background task
    process_answer_sheet_batch_task.delay(
        str(batch.id),
        files_data,
        exam_id,
        grading_level
    )

    return {
        "batch_id": str(batch.id),
        "status": "queued",
        "total_files": batch.total_count,
        "message": "Answer sheets uploaded and queued for evaluation."
    }


@router.get("/batch/{batch_id}/progress")
async def get_batch_progress(batch_id: str, user: dict = Depends(require_role(["admin", "teacher"]))):
    """Return a real-time progress update for the batch evaluation."""
    batch = await Batch.get(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch job not found")

    total = batch.total_count
    processed = batch.processed_count + batch.failed_count + batch.ocr_completed_count
    progress_percentage = int((processed / total) * 100.0) if total > 0 else 0

    return {
        "batch_id": str(batch.id),
        "exam_id": batch.exam_id,
        "status": batch.status,
        "current_step": batch.current_step,
        "total_count": total,
        "processed_count": batch.processed_count,
        "failed_count": batch.failed_count,
        "in_progress_count": batch.in_progress_count,
        "progress_percentage": progress_percentage,
        "error_message": batch.error_message,
        "updated_at": batch.updated_at
    }


@router.get("/{evaluation_id}")
async def get_evaluation(evaluation_id: str, user: dict = Depends(require_role(["admin", "teacher"]))):
    """Retrieve details of a single evaluation result by ID."""
    evaluation = await EvaluationResult.get(evaluation_id)
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not found")
        
    qp = await QuestionPaper.get(evaluation.paper_id)
    questions = await Question.find(Question.paper_id == evaluation.paper_id).to_list()
    q_map = {str(q.id): q for q in questions}

    details = []
    for q_id, s_ans in evaluation.answers.items():
        q_obj = q_map.get(q_id)
        if q_obj:
            q_annotations = evaluation.annotations.get(q_id) or evaluation.annotations.get(str(q_obj.id)) or []
            details.append({
                "id": str(q_id),
                "question": q_obj.question_text,
                "reference_answer": q_obj.reference_answer,
                "max_marks": q_obj.marks,
                "student_answer": s_ans,
                "similarity_score": round(evaluation.similarity_scores.get(q_id, 0.0), 2),
                "marks_obtained": evaluation.marks.get(q_id, 0.0),
                "feedback": evaluation.question_feedbacks.get(q_id, ""),
                "annotations": q_annotations
            })

    return {
        "id": str(evaluation.id),
        "student_name": evaluation.student_name,
        "student_roll": evaluation.student_roll,
        "exam_name": qp.exam_name if qp else "Unknown Exam",
        "obtained_marks": evaluation.obtained_marks,
        "total_marks": evaluation.total_marks,
        "percentage": round(evaluation.percentage, 2),
        "grade": evaluation.grade,
        "plagiarism_score": round(evaluation.plagiarism_score, 2),
        "flagged_for_review": evaluation.flagged_for_review,
        "confidence_level": getattr(evaluation, "confidence_level", "high"),
        "private_notes": getattr(evaluation, "private_notes", ""),
        "moderation_status": getattr(evaluation, "moderation_status", None),
        "moderation_notes": getattr(evaluation, "moderation_notes", None),
        "flag_follow_up": getattr(evaluation, "flag_follow_up", False),
        "follow_up_reason": getattr(evaluation, "follow_up_reason", None),
        "created_at": evaluation.created_at,
        "details": details
    }


@router.put("/{evaluation_id}/adjust-grade")
async def adjust_grade(evaluation_id: str, payload: dict[str, Any], user: dict = Depends(require_role(["admin", "teacher"]))):
    """Adjust marks and feedback comments manually for an evaluation."""
    evaluation = await EvaluationResult.get(evaluation_id)
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not found")

    new_marks = payload.get("new_marks")  # Dictionary of question_id -> new_mark
    new_feedbacks = payload.get("new_feedbacks")  # Dictionary of question_id -> new_feedback

    updated = False

    if new_marks:
        for q_id, new_mark in new_marks.items():
            if q_id in evaluation.marks:
                evaluation.marks[q_id] = float(new_mark)
                updated = True
        
        # Recalculate totals
        evaluation.obtained_marks = sum(evaluation.marks.values())
        if evaluation.total_marks > 0:
            evaluation.percentage = (evaluation.obtained_marks / evaluation.total_marks) * 100.0
        evaluation.grade = calculate_grade(evaluation.percentage)
        updated = True

    if new_feedbacks:
        for q_id, new_fb in new_feedbacks.items():
            evaluation.question_feedbacks[q_id] = str(new_fb)
            updated = True

    if updated:
        await evaluation.save()

    return {
        "message": "Evaluation adjusted successfully",
        "obtained_marks": evaluation.obtained_marks,
        "percentage": round(evaluation.percentage, 2),
        "grade": evaluation.grade
    }


# ==========================================
# PART G: GRADE DISPUTE WORKFLOW
# ==========================================

from pydantic import BaseModel
from typing import Optional

class DisputeCreateRequest(BaseModel):
    evaluation_id: str
    question_number: int
    reason: str
    raised_by: str = "teacher"


@router.post("/dispute")
async def raise_grade_dispute(
    data: DisputeCreateRequest,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Raise a grade dispute for a specific question's score in an evaluation."""
    from app.models.grade_dispute import GradeDispute
    
    evaluation = await EvaluationResult.get(ObjectId(data.evaluation_id))
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation result not found")
        
    dispute = GradeDispute(
        evaluation_id=ObjectId(data.evaluation_id),
        question_number=data.question_number,
        raised_by=data.raised_by,
        reason=data.reason,
        status="open"
    )
    await dispute.insert()
    
    from app.models.audit_log import AuditLog
    await AuditLog(
        action="raise_dispute",
        user_id=str(user["sub"]),
        details=f"Raised dispute for evaluation {data.evaluation_id}, Q{data.question_number}.",
    ).insert()
    
    return {"message": "Grade dispute raised successfully", "dispute_id": str(dispute.id)}


@router.get("/disputes/list")
async def list_grade_disputes(
    status: Optional[str] = None,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Retrieve the queue list of open or resolved disputes."""
    from app.models.grade_dispute import GradeDispute
    from app.models.system_config import SystemConfig
    
    config = await SystemConfig.find_one()
    days_threshold = getattr(config, "dispute_escalation_threshold", 5) if config else 5
    
    query = {}
    if status:
        query["status"] = status
    disputes = await GradeDispute.find(query).to_list()
    
    output = []
    for d in disputes:
        eval_res = await EvaluationResult.get(d.evaluation_id)
        
        # Check if escalated
        time_diff = datetime.utcnow() - d.created_at
        escalated = (d.status in ["open", "under_review"]) and (time_diff.days >= days_threshold)
        
        output.append({
            "id": str(d.id),
            "evaluation_id": str(d.evaluation_id),
            "question_number": d.question_number,
            "raised_by": d.raised_by,
            "reason": d.reason,
            "status": d.status,
            "student_name": eval_res.student_name if eval_res else "Unknown",
            "created_at": d.created_at,
            "resolution_notes": d.resolution_notes,
            "resolved_at": d.resolved_at,
            "original_marks": getattr(d, "original_marks", None),
            "override_marks": getattr(d, "override_marks", None),
            "escalated": escalated
        })
    return output


class DisputeResolveRequest(BaseModel):
    resolution_notes: str
    override_marks: Optional[float] = None


@router.put("/disputes/{dispute_id}/resolve")
async def resolve_grade_dispute(
    dispute_id: str,
    data: DisputeResolveRequest,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Resolve a grade dispute with optional marks override adjustments."""
    from app.models.grade_dispute import GradeDispute
    
    dispute = await GradeDispute.get(ObjectId(dispute_id))
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
        
    evaluation = await EvaluationResult.get(dispute.evaluation_id)
    if not evaluation:
        raise HTTPException(status_code=404, detail="Associated evaluation result not found")
        
    dispute.status = "resolved"
    dispute.resolution_notes = data.resolution_notes
    dispute.resolved_by = ObjectId(user["sub"])
    dispute.resolved_at = datetime.utcnow()
    
    from app.models.audit_log import AuditLog
    old_marks = dict(evaluation.marks)
    
    if data.override_marks is not None:
        questions = await Question.find(Question.paper_id == evaluation.paper_id).to_list()
        if len(questions) >= dispute.question_number:
            sorted_qs = sorted(questions, key=lambda q: getattr(q, "created_at", datetime.min))
            target_q = sorted_qs[dispute.question_number - 1]
            target_q_id = str(target_q.id)
            
            dispute.original_marks = old_marks.get(target_q_id, 0.0)
            dispute.override_marks = data.override_marks
            
            evaluation.marks[target_q_id] = data.override_marks
            evaluation.obtained_marks = sum(evaluation.marks.values())
            if evaluation.total_marks > 0:
                evaluation.percentage = (evaluation.obtained_marks / evaluation.total_marks) * 100.0
            evaluation.grade = calculate_grade(evaluation.percentage)
            await evaluation.save()

            # Dynamic collaborative propagation
            for js in getattr(dispute, "joined_students", []):
                try:
                    js_ev = await EvaluationResult.get(ObjectId(js["evaluation_id"]))
                    if js_ev:
                        js_ev.marks[target_q_id] = data.override_marks
                        js_ev.obtained_marks = sum(js_ev.marks.values())
                        if js_ev.total_marks > 0:
                            js_ev.percentage = (js_ev.obtained_marks / js_ev.total_marks) * 100.0
                        js_ev.grade = calculate_grade(js_ev.percentage)
                        await js_ev.save()
                except Exception as e:
                    print(f"Failed to propagate dispute resolve to co-disputant: {e}")
            
            await AuditLog(
                action="resolve_dispute_override",
                user_id=str(user["sub"]),
                details=f"Resolved dispute {dispute_id} with override: Q{dispute.question_number} marks adjusted from {old_marks.get(target_q_id, 0.0)} to {data.override_marks} (propagated to {len(getattr(dispute, 'joined_students', []))} co-disputants).",
            ).insert()
        else:
            raise HTTPException(status_code=400, detail="Invalid question number match in paper questions.")
    else:
        await AuditLog(
            action="resolve_dispute_confirm",
            user_id=str(user["sub"]),
            details=f"Resolved dispute {dispute_id} confirming original grading.",
        ).insert()
        
    await dispute.save()
    return {"message": "Dispute resolved successfully", "status": "resolved"}
