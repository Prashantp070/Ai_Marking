import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException

from app.api.routes.student import get_remedial_plan, force_generate_remedial_plan
from app.api.routes.teacher import save_teacher_audio_feedback, SaveAudioFeedbackBody
from app.api.routes.admin import get_grade_discrepancies
from app.models.student import Student
from app.models.remedial_plan import RemedialPlan
from app.models.evaluation import EvaluationResult
from app.models.audit_log import AuditLog


@pytest.fixture(autouse=True)
def mock_beanie_advanced():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_ad"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.student.Student.get_settings", return_value=mock_sett), \
         patch("app.models.remedial_plan.RemedialPlan.get_settings", return_value=mock_sett), \
         patch("app.models.evaluation.EvaluationResult.get_settings", return_value=mock_sett), \
         patch("app.models.audit_log.AuditLog.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.remedial_plan.RemedialPlan.find_one", new_callable=AsyncMock)
async def test_get_existing_remedial_plan(mock_plan_find, mock_student_find):
    mock_student = MagicMock()
    mock_student.student_id = "STU_R1"
    mock_student_find.return_value = mock_student

    plan = RemedialPlan(
        student_id="STU_R1",
        subject_id="Maths",
        weak_topics=["Test1"],
        study_roadmap="Focus on fractions."
    )
    mock_plan_find.return_value = plan

    res = await get_remedial_plan(
        subject_id="Maths",
        current_user={"sub": str(ObjectId()), "role": "student"}
    )
    assert res["subject_id"] == "Maths"
    assert res["study_roadmap"] == "Focus on fractions."


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
async def test_save_audio_feedback(mock_eval_get, mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    
    eval_res = EvaluationResult(
        paper_id=ObjectId(),
        student_name="Test Student",
        answers={},
        similarity_scores={},
        marks={},
        audio_feedbacks={}
    )
    mock_eval_get.return_value = eval_res

    with patch("app.models.evaluation.EvaluationResult.save", new_callable=AsyncMock) as mock_save:
        body = SaveAudioFeedbackBody(audio_url="/audio/test.mp3")
        res = await save_teacher_audio_feedback(
            eval_id=str(ObjectId()),
            q_num=2,
            body=body,
            user={"sub": str(ObjectId()), "role": "teacher"}
        )
        assert res["message"] == "Audio feedback annotation saved successfully"
        assert eval_res.audio_feedbacks["q2"] == "/audio/test.mp3"
        mock_save.assert_called_once()


@pytest.mark.asyncio
@patch("app.models.audit_log.AuditLog.find")
async def test_get_grade_discrepancies_admin(mock_log_find):
    log = AuditLog(
        user_id="TEACH_01",
        action="apply_grace_marks",
        resource_type="term_result",
        resource_id=str(ObjectId()),
        before_state={"percentage": 37.0},
        after_state={"percentage": 40.0}
    )
    
    mock_cursor = MagicMock()
    mock_cursor.sort = MagicMock(return_value=mock_cursor)
    mock_cursor.to_list = AsyncMock(return_value=[log])
    mock_log_find.return_value = mock_cursor

    res = await get_grade_discrepancies(user={"sub": str(ObjectId()), "role": "admin"})
    assert len(res) == 1
    assert res[0]["action"] == "Apply Grace Marks"
    assert res[0]["difference"] == 3.0
