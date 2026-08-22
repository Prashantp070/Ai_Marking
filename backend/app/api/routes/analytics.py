"""Analytics API endpoints for class performance, question analysis, trends, and risk profiling."""
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Dict, Any
from bson import ObjectId

from app.core.security import require_role
from app.models.teacher import Teacher
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytics"])


async def get_teacher_by_user_id(user_id: str) -> Teacher:
    """Helper to retrieve teacher profile by user ID."""
    teacher = await Teacher.find_one(Teacher.user_id == ObjectId(user_id))
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found.")
    return teacher


@router.get("/class/{class_id}")
async def class_analytics(
    class_id: str,
    exam_id: str = Query(..., description="ID of the exam to query class stats for"),
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Return comprehensive class-wide statistics for a specific exam."""
    try:
        return await AnalyticsService.get_class_analytics(exam_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch class analytics: {str(e)}")


@router.get("/student/{student_id}")
async def student_analytics(
    student_id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Return individual student statistics, trends, strengths, and weaknesses."""
    try:
        # student_id maps to student name or roll number in evaluations
        return await AnalyticsService.get_student_analytics(student_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch student analytics: {str(e)}")


@router.get("/questions/{exam_id}")
async def question_analytics(
    exam_id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Return detailed question-level difficulty and score analytics for an exam."""
    try:
        return await AnalyticsService.get_question_analytics(exam_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch question analytics: {str(e)}")


@router.get("/trends/{class_id}")
async def performance_trends(
    class_id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Return timeline performance trends across all exams."""
    try:
        teacher = await get_teacher_by_user_id(user["sub"])
        return await AnalyticsService.get_class_trends(str(teacher.id))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch performance trends: {str(e)}")


@router.get("/at-risk-students/{class_id}")
async def at_risk_students(
    class_id: str,
    exam_id: str = Query(..., description="ID of the exam to query at-risk students for"),
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Return a list of students flagged as at-risk due to low scores or declining performance."""
    try:
        return await AnalyticsService.get_at_risk_students(exam_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to identify at-risk students: {str(e)}")
