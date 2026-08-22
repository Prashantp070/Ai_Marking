"""Service for compiling class-wide, student-level, question-wise, and predictive analytics."""
import logging
import math
from datetime import datetime
from typing import Any, Dict, List, Optional
from bson import ObjectId

from ..models.evaluation import EvaluationResult
from ..models.question_paper import Question, QuestionPaper

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Provides comprehensive analytical methods for exams, students, and class performance."""

    @staticmethod
    async def get_class_analytics(exam_id: str) -> Dict[str, Any]:
        """Compute class-wide statistics including standard deviation, median, and grade distributions."""
        evaluations = await EvaluationResult.find(EvaluationResult.paper_id == ObjectId(exam_id)).to_list()
        
        if not evaluations:
            return {
                "exam_id": exam_id,
                "total_students": 0,
                "average_score": 0.0,
                "median_score": 0.0,
                "highest_score": 0.0,
                "lowest_score": 0.0,
                "std_deviation": 0.0,
                "grade_distribution": {"A": 0, "B": 0, "C": 0, "D": 0, "F": 0},
                "student_scores": []
            }

        scores = [float(item.obtained_marks or 0.0) for item in evaluations]
        total_possible = evaluations[0].total_marks or 100.0
        scores_sorted = sorted(scores)
        count = len(scores_sorted)

        # Average
        mean = sum(scores) / count
        
        # Median
        mid = count // 2
        if count % 2 == 1:
            median = scores_sorted[mid]
        else:
            median = (scores_sorted[mid - 1] + scores_sorted[mid]) / 2.0

        # Std Dev
        variance = sum((x - mean) ** 2 for x in scores) / count
        std_dev = math.sqrt(variance)

        # Grade distribution based on percentages
        grades = {"A": 0, "B": 0, "C": 0, "D": 0, "F": 0}
        student_scores = []

        for item in evaluations:
            grades[item.grade] = grades.get(item.grade, 0) + 1
            student_scores.append({
                "student_name": item.student_name,
                "student_roll": item.student_roll,
                "obtained_marks": round(item.obtained_marks, 2),
                "percentage": round(item.percentage, 2),
                "grade": item.grade,
                "evaluation_id": str(item.id)
            })

        return {
            "exam_id": exam_id,
            "total_students": count,
            "average_score": round(mean, 2),
            "median_score": round(median, 2),
            "highest_score": round(max(scores), 2),
            "lowest_score": round(min(scores), 2),
            "std_deviation": round(std_dev, 2),
            "total_possible_marks": total_possible,
            "grade_distribution": grades,
            "student_scores": sorted(student_scores, key=lambda x: x["obtained_marks"], reverse=True)
        }

    @staticmethod
    async def get_student_analytics(student_name_or_roll: str) -> Dict[str, Any]:
        """Generate individual student analytics, comparing them with class averages."""
        # Find evaluations matching student_name or student_roll
        evaluations = await EvaluationResult.find(
            (EvaluationResult.student_name == student_name_or_roll) | 
            (EvaluationResult.student_roll == student_name_or_roll)
        ).to_list()

        if not evaluations:
            return {
                "student": student_name_or_roll,
                "exams_taken": 0,
                "average_percentage": 0.0,
                "performance_trend": [],
                "strengths": [],
                "weaknesses": []
            }

        performance_trend = []
        strengths = []
        weaknesses = []
        total_percentage_sum = 0.0

        for ev in evaluations:
            qp = await QuestionPaper.get(ev.paper_id)
            exam_name = qp.exam_name if qp else "Unknown Exam"
            
            # Fetch all evaluations for this paper to calculate class average
            class_evals = await EvaluationResult.find(EvaluationResult.paper_id == ev.paper_id).to_list()
            class_avg = (sum(c.obtained_marks for c in class_evals) / len(class_evals)) if class_evals else 0.0
            
            performance_trend.append({
                "exam_id": str(ev.paper_id),
                "exam_name": exam_name,
                "obtained_marks": round(ev.obtained_marks, 2),
                "total_marks": ev.total_marks,
                "percentage": round(ev.percentage, 2),
                "grade": ev.grade,
                "class_average": round(class_avg, 2),
                "plagiarism_score": round(ev.plagiarism_score, 2),
                "date": ev.created_at.strftime("%Y-%m-%d")
            })

            total_percentage_sum += ev.percentage

            # Map strengths / weaknesses question-wise
            questions = await Question.find(Question.paper_id == ev.paper_id).to_list()
            q_map = {str(q.id): q for q in questions}

            for q_id, mark in ev.marks.items():
                q_obj = q_map.get(q_id)
                if q_obj and q_obj.marks > 0:
                    q_pct = (mark / q_obj.marks) * 100.0
                    q_summary = f"{exam_name}: {q_obj.question_text[:40]}..."
                    if q_pct >= 80.0:
                        strengths.append(q_summary)
                    elif q_pct < 50.0:
                        weaknesses.append(q_summary)

        return {
            "student_name": evaluations[0].student_name,
            "student_roll": evaluations[0].student_roll,
            "exams_taken": len(evaluations),
            "average_percentage": round(total_percentage_sum / len(evaluations), 2),
            "performance_trend": sorted(performance_trend, key=lambda x: x["date"]),
            "strengths": list(set(strengths))[:5],
            "weaknesses": list(set(weaknesses))[:5]
        }

    @staticmethod
    async def get_question_analytics(exam_id: str) -> Dict[str, Any]:
        """Analyze performance of each question in an exam to evaluate difficulty and mistakes."""
        evaluations = await EvaluationResult.find(EvaluationResult.paper_id == ObjectId(exam_id)).to_list()
        questions = await Question.find(Question.paper_id == ObjectId(exam_id)).to_list()

        if not evaluations or not questions:
            return {"exam_id": exam_id, "questions": []}

        question_stats = []
        for idx, q in enumerate(questions):
            q_id_str = str(q.id)
            marks_list = []
            
            for ev in evaluations:
                if q_id_str in ev.marks:
                    marks_list.append(ev.marks[q_id_str])

            count = len(marks_list)
            if count > 0:
                avg_score = sum(marks_list) / count
                success_rate = (avg_score / q.marks) if q.marks > 0 else 0.0
            else:
                avg_score = 0.0
                success_rate = 0.0

            # Difficulty detection
            if success_rate < 0.45:
                difficulty = "hard"
            elif success_rate > 0.75:
                difficulty = "easy"
            else:
                difficulty = "medium"

            question_stats.append({
                "question_id": q_id_str,
                "question_number": idx + 1,
                "question_text": q.question_text,
                "max_marks": q.marks,
                "average_score": round(avg_score, 2),
                "success_rate": round(success_rate * 100, 2),
                "difficulty": difficulty
            })

        return {
            "exam_id": exam_id,
            "questions": question_stats
        }

    @staticmethod
    async def get_class_trends(teacher_id: str) -> List[Dict[str, Any]]:
        """Return performance trends across all exams created by a teacher."""
        papers = await QuestionPaper.find(QuestionPaper.created_by == ObjectId(teacher_id)).to_list()
        
        trends = []
        for paper in papers:
            evals = await EvaluationResult.find(EvaluationResult.paper_id == paper.id).to_list()
            if not evals:
                continue
            
            avg_score = sum(e.obtained_marks for e in evals) / len(evals)
            trends.append({
                "exam_id": str(paper.id),
                "exam_name": paper.exam_name,
                "subject": paper.subject,
                "total_sheets": len(evals),
                "average_score": round(avg_score, 2),
                "created_at": paper.created_at.strftime("%Y-%m-%d")
            })

        return sorted(trends, key=lambda x: x["created_at"])

    @staticmethod
    async def get_at_risk_students(exam_id: str) -> List[Dict[str, Any]]:
        """Identify students scoring below 50% or showing declining trends and recommend interventions."""
        evaluations = await EvaluationResult.find(EvaluationResult.paper_id == ObjectId(exam_id)).to_list()
        
        at_risk = []
        for ev in evaluations:
            # Check 1: Score below 50% in current exam
            is_low_score = ev.percentage < 50.0

            # Check 2: Declining trend across last 3 exams
            is_declining = False
            if ev.student_roll:
                past_evals = await EvaluationResult.find(EvaluationResult.student_roll == ev.student_roll).to_list()
                past_evals_sorted = sorted(past_evals, key=lambda x: x.created_at)
                if len(past_evals_sorted) >= 2:
                    # Compare percentages
                    percentages = [x.percentage for x in past_evals_sorted[-3:]]
                    if len(percentages) >= 2 and percentages[-1] < percentages[-2]:
                        is_declining = True

            if is_low_score or is_declining:
                # Find specific questions where student struggled (marks < 40% of max)
                questions = await Question.find(Question.paper_id == ev.paper_id).to_list()
                struggled_topics = []
                
                for idx, q in enumerate(questions):
                    obtained = ev.marks.get(str(q.id), 0.0)
                    if q.marks > 0 and (obtained / q.marks) < 0.40:
                        struggled_topics.append(f"Q{idx+1} ({q.question_text[:30]}...)")

                recommendation = "Provide supplementary reading material."
                if struggled_topics:
                    recommendation = f"Reinforce concepts related to: {', '.join(struggled_topics[:2])}."

                at_risk.append({
                    "student_name": ev.student_name,
                    "student_roll": ev.student_roll,
                    "percentage": round(ev.percentage, 2),
                    "grade": ev.grade,
                    "reason": "Low score (<50%)" if is_low_score else "Declining performance trend",
                    "struggled_topics": struggled_topics,
                    "recommendation": recommendation
                })

        return at_risk
