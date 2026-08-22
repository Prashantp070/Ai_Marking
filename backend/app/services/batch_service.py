"""Batch processing helpers for bulk answer-sheet evaluation."""
from __future__ import annotations

from typing import Any

from app.models.evaluation import EvaluationResult
from app.services.evaluation_service import evaluate_answer


class BatchProcessingService:
    """Coordinate a lightweight batch evaluation workflow."""

    @staticmethod
    async def process_batch(items: list[dict[str, Any]]) -> dict[str, Any]:
        """Process a list of simple answer-sheet items and return results."""
        results = []
        for item in items:
            student_answer = item.get("student_answer", "")
            reference_answer = item.get("reference_answer", "")
            max_marks = float(item.get("max_marks", 10))
            grading_mode = item.get("grading_mode", "medium")
            similarity, marks, feedback, metadata = evaluate_answer(
                student_answer,
                reference_answer,
                max_marks,
                grading_mode=grading_mode,
            )
            results.append(
                {
                    "student_name": item.get("student_name", "Unknown"),
                    "similarity": similarity,
                    "marks": marks,
                    "feedback": feedback,
                    "metadata": metadata,
                }
            )

        return {
            "status": "completed",
            "processed": len(results),
            "results": results,
        }
