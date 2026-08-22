import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException

from app.api.routes.student import (
    get_evaluation_clarification_history,
    post_evaluation_clarification_query,
    download_student_report_card,
    public_verify_report_card,
    ChatQueryBody
)
from app.api.routes.teacher import (
    get_early_warning_alerts,
    get_subject_grace_policy,
    update_subject_grace_policy,
    apply_grace_marks_moderation,
    UpdateGracePolicyBody
)
from app.models.grace_policy import GracePolicy
from app.models.term_result import TermResult
from app.models.clarification_message import ClarificationMessage
from app.models.student import Student
from app.models.audit_log import AuditLog


@pytest.fixture(autouse=True)
def mock_settings_all():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_col"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.grace_policy.GracePolicy.get_settings", return_value=mock_sett), \
         patch("app.models.term_result.TermResult.get_settings", return_value=mock_sett), \
         patch("app.models.clarification_message.ClarificationMessage.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett), \
         patch("app.models.audit_log.AuditLog.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.grace_policy.GracePolicy.find_one", new_callable=AsyncMock)
async def test_get_grace_policy(mock_find_one, mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    mock_find_one.return_value = None

    # Verify fallback defaults
    res = await get_subject_grace_policy(
        class_name="Class-10",
        subject_id="Maths",
        user={"sub": str(ObjectId()), "role": "teacher"}
    )
    assert res["passing_threshold"] == 40.0
    assert res["max_grace_marks"] == 5.0


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.grace_policy.GracePolicy.find_one", new_callable=AsyncMock)
@patch("app.models.grace_policy.GracePolicy.insert", new_callable=AsyncMock)
async def test_update_grace_policy(mock_insert, mock_find_one, mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    mock_find_one.return_value = None

    body = UpdateGracePolicyBody(passing_threshold=45.0, max_grace_marks=6.0)
    res = await update_subject_grace_policy(
        class_name="Class-10",
        subject_id="Maths",
        body=body,
        user={"sub": str(ObjectId()), "role": "teacher"}
    )
    assert res["message"] == "Grace policy saved successfully"
    mock_insert.assert_called_once()


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.grace_policy.GracePolicy.find_one", new_callable=AsyncMock)
@patch("app.models.term_result.TermResult.find")
@patch("app.models.audit_log.AuditLog.insert", new_callable=AsyncMock)
async def test_apply_grace_marks_moderation(mock_audit_insert, mock_term_find, mock_policy_find_one, mock_get_teacher):
    mock_teacher = MagicMock()
    mock_teacher.user_id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    policy = GracePolicy(class_id="Class-10", subject_id="Maths", passing_threshold=40.0, max_grace_marks=5.0)
    mock_policy_find_one.return_value = policy

    student_result = TermResult(
        id=ObjectId(),
        student_id="STU001",
        student_name="Marginal Student",
        roll_number="12",
        class_id="Class-10",
        subject_id="Maths",
        grading_scheme="school",
        academic_year="2026",
        marks={"unit_test_1": 12, "unit_test_2": 15, "half_yearly": 10, "yearly_exam": 0},
        max_marks={"unit_test_1": 20, "unit_test_2": 20, "half_yearly": 40, "yearly_exam": 20},
        final_percentage=37.0,
        final_grade="F"
    )
    # Sum of max marks = 100
    # Sum of obtained marks = 37
    # Deficit to 40% passing is 3 marks, which is <= max_grace_marks (5)

    mock_cursor = MagicMock()
    mock_cursor.to_list = AsyncMock(return_value=[student_result])
    mock_term_find.return_value = mock_cursor

    with patch("app.models.term_result.TermResult.save", new_callable=AsyncMock) as mock_save:
        res = await apply_grace_marks_moderation(
            class_name="Class-10",
            subject_id="Maths",
            user={"sub": str(ObjectId()), "role": "teacher"}
        )
        assert "Applied grace marks to 1 student(s)" in res["message"]
        mock_save.assert_called_once()
        mock_audit_insert.assert_called_once()


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.clarification_message.ClarificationMessage.find")
async def test_get_clarification_history(mock_message_find, mock_student_find_one):
    mock_student = MagicMock()
    mock_student.student_id = "STU11"
    mock_student_find_one.return_value = mock_student

    mock_msg = ClarificationMessage(
        evaluation_id=ObjectId(),
        question_number=1,
        student_id="STU11",
        role="student",
        message_text="Help"
    )
    mock_cursor = MagicMock()
    mock_cursor.sort = MagicMock(return_value=mock_cursor)
    mock_cursor.to_list = AsyncMock(return_value=[mock_msg])
    mock_message_find.return_value = mock_cursor

    res = await get_evaluation_clarification_history(
        eval_id=str(ObjectId()),
        q_num=1,
        current_user={"sub": str(ObjectId()), "role": "student"}
    )
    assert len(res) == 1
    assert res[0]["message_text"] == "Help"


@pytest.mark.asyncio
@patch("app.models.student.Student.get", new_callable=AsyncMock)
@patch("app.models.term_result.TermResult.find")
async def test_public_verify_report_card(mock_term_find, mock_student_get):
    mock_student = MagicMock()
    mock_student.name = "Verified Name"
    mock_student.roll_number = "10"
    mock_student.class_id = "Class-10"
    mock_student.student_id = "STU10"
    mock_student_get.return_value = mock_student

    mock_cursor = MagicMock()
    mock_cursor.to_list = AsyncMock(return_value=[])
    mock_term_find.return_value = mock_cursor

    res = await public_verify_report_card(verification_hash=str(ObjectId()))
    assert res["student_name_masked"] == "V******* N***"
    assert res["verified"] is True
