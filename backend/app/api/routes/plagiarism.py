"""Plagiarism API endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Any
from bson import ObjectId

from ...core.security import require_role
from ...models.plagiarism_report import PlagiarismReport
from ...models.evaluation import EvaluationResult
from ...services.plagiarism_detection_service import PlagiarismDetectionService

router = APIRouter(prefix="/plagiarism", tags=["Plagiarism"])


@router.post("/check/{evaluation_id}")
async def check_plagiarism(
    evaluation_id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Start plagiarism check for a specific evaluation. Computes similarity scores peer-to-peer."""
    try:
        evaluation = await EvaluationResult.get(evaluation_id)
        if not evaluation:
            raise HTTPException(status_code=404, detail="Evaluation not found")
        
        report = await PlagiarismDetectionService.build_report(
            evaluation_id=evaluation_id,
            student_id=evaluation.student_roll or "unknown",
            exam_id=str(evaluation.paper_id)
        )
        
        # Update evaluation record with plagiarism findings
        evaluation.plagiarism_score = report.get("overall_similarity", 0.0)
        evaluation.flagged_for_review = report.get("is_flagged", False)
        await evaluation.save()

        return report
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Plagiarism check failed: {str(e)}")


@router.get("/report/{evaluation_id}")
async def get_plagiarism_report(
    evaluation_id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Retrieve plagiarism report for an evaluation."""
    report = await PlagiarismReport.find_one(PlagiarismReport.evaluation_id == evaluation_id)
    if not report:
        # If the report is missing, try to compile it on the fly
        try:
            evaluation = await EvaluationResult.get(evaluation_id)
            if not evaluation:
                raise HTTPException(status_code=404, detail="Evaluation not found")
            report_dict = await PlagiarismDetectionService.build_report(
                evaluation_id=evaluation_id,
                student_id=evaluation.student_roll or "unknown",
                exam_id=str(evaluation.paper_id)
            )
            return report_dict
        except Exception:
            raise HTTPException(status_code=404, detail="Plagiarism report not found and could not be generated.")

    severity_level = "low"
    if report.overall_similarity >= 0.85:
        severity_level = "high"
    elif report.overall_similarity >= 0.50:
        severity_level = "medium"

    return {
        "id": str(report.id),
        "evaluation_id": report.evaluation_id,
        "overall_similarity": report.overall_similarity,
        "severity_level": severity_level,
        "is_flagged": report.is_flagged,
        "peer_matches": report.peer_matches,
        "web_matches": report.web_matches,
        "created_at": report.created_at
    }


@router.get("/flagged")
async def get_flagged_submissions(
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Retrieve all evaluations flagged for potential plagiarism (similarity score >= 0.85)."""
    reports = await PlagiarismReport.find(PlagiarismReport.is_flagged == True).to_list()
    
    flagged_list = []
    for r in reports:
        eval_res = await EvaluationResult.get(r.evaluation_id)
        if eval_res:
            flagged_list.append({
                "report_id": str(r.id),
                "evaluation_id": r.evaluation_id,
                "student_name": eval_res.student_name,
                "student_roll": eval_res.student_roll,
                "exam_id": r.exam_id,
                "overall_similarity": r.overall_similarity,
                "created_at": r.created_at
            })
            
    return flagged_list
