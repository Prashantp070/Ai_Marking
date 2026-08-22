import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from bson import ObjectId
from fastapi import HTTPException
from app.api.routes.teacher import get_question_clusters, apply_cluster_grade, ApplyClusterGradeRequest

@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.find")
@patch("app.services.ai_evaluation_service.calculate_semantic_similarity")
async def test_get_question_clusters(mock_sim, mock_eval_find):
    # Mock evaluations
    ev1 = MagicMock()
    ev1.id = ObjectId()
    ev1.student_name = "Elena"
    ev1.student_roll = "10"
    ev1.answers = {"q1": "Answer A"}
    ev1.marks = {"q1": 4.0}
    ev1.question_feedbacks = {"q1": "Good"}
    ev1.plagiarism_score = 0.0

    ev2 = MagicMock()
    ev2.id = ObjectId()
    ev2.student_name = "Alice"
    ev2.student_roll = "11"
    ev2.answers = {"q1": "Answer A"}
    ev2.marks = {"q1": 4.0}
    ev2.question_feedbacks = {"q1": "Good"}
    ev2.plagiarism_score = 0.0

    mock_find_res = MagicMock()
    mock_find_res.to_list = AsyncMock(return_value=[ev1, ev2])
    mock_eval_find.return_value = mock_find_res

    # Mock semantic similarity to return 1.0 (exact match)
    mock_sim.return_value = 1.0

    res = await get_question_clusters(
        exam_id=str(ObjectId()),
        question_id="q1",
        user={"sub": str(ObjectId()), "role": "teacher"}
    )
    
    assert len(res) == 1
    assert res[0]["total_count"] == 2
    assert res[0]["representative"]["student_name"] == "Elena"
    assert res[0]["members"][0]["student_name"] == "Alice"

@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
@patch("app.models.audit_log.AuditLog")
async def test_apply_cluster_grade(mock_audit_log, mock_eval_get):
    ev1 = MagicMock()
    ev1.id = ObjectId()
    ev1.marks = {"q1": 2.0}
    ev1.total_marks = 10.0
    ev1.obtained_marks = 2.0
    ev1.percentage = 20.0
    ev1.grade = "F"
    ev1.question_feedbacks = {"q1": ""}
    ev1.save = AsyncMock()

    mock_eval_get.return_value = ev1
    
    # Mock AuditLog instance and insert method
    mock_audit_instance = MagicMock()
    mock_audit_instance.insert = AsyncMock()
    mock_audit_log.return_value = mock_audit_instance

    payload = ApplyClusterGradeRequest(
        evaluation_ids=[str(ev1.id)],
        marks=5.0,
        feedback="Updated Feedback"
    )

    res = await apply_cluster_grade(
        exam_id=str(ObjectId()),
        question_id="q1",
        data=payload,
        user={"sub": str(ObjectId()), "role": "teacher"}
    )

    assert "Successfully applied grade" in res["message"]
    assert ev1.marks["q1"] == 5.0
    assert ev1.obtained_marks == 5.0
    assert ev1.grade == "D"
    assert ev1.question_feedbacks["q1"] == "Updated Feedback"
    mock_audit_log.assert_called()
