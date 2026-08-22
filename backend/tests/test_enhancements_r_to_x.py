import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException
from typing import Optional, List, Dict, Any

from app.api.routes.teacher import (
    get_feedback_templates,
    add_feedback_template,
    delete_feedback_template,
    get_my_grading_pattern,
    create_second_opinion_request,
    list_pending_opinions,
    respond_second_opinion,
    get_second_opinions,
    get_my_pending_batches,
    save_annotations,
    classroom_rollover,
    upload_syllabus_material,
    list_teacher_syllabus_materials,
    update_follow_up,
    get_my_follow_ups,
    AddTemplateBody,
    SecondOpinionBody,
    RespondOpinionBody,
    AnnotationsBody,
    RolloverBody,
    FollowUpBody
)
from app.api.routes.admin import (
    post_institution_announcement,
    moderate_evaluation,
    ModerationBody
)

from app.models.feedback_template import FeedbackTemplate
from app.models.second_opinion import SecondOpinionRequest
from app.models.evaluation import EvaluationResult
from app.models.classroom import Classroom
from app.models.student import Student
from app.models.syllabus_material import SyllabusMaterial
from app.models.question_paper import QuestionPaper
from app.models.audit_log import AuditLog
from app.models.teacher import Teacher

@pytest.fixture(autouse=True)
def mock_beanie_settings():
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_collection"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    # Rebuild RolloverBody model to resolve Pydantic type annotation errors
    try:
        RolloverBody.model_rebuild()
    except Exception:
        pass
        
    with patch("app.models.feedback_template.FeedbackTemplate.get_settings", return_value=mock_sett), \
         patch("app.models.second_opinion.SecondOpinionRequest.get_settings", return_value=mock_sett), \
         patch("app.models.evaluation.EvaluationResult.get_settings", return_value=mock_sett), \
         patch("app.models.classroom.Classroom.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett), \
         patch("app.models.syllabus_material.SyllabusMaterial.get_settings", return_value=mock_sett), \
         patch("app.models.question_paper.QuestionPaper.get_settings", return_value=mock_sett), \
         patch("app.models.audit_log.AuditLog.get_settings", return_value=mock_sett), \
         patch("app.models.teacher.Teacher.get_settings", return_value=mock_sett):
        yield

@pytest.mark.asyncio
@patch("app.models.feedback_template.FeedbackTemplate.find")
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_get_feedback_templates(mock_get_teacher, mock_find):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    mock_cursor = MagicMock()
    mock_cursor.to_list = AsyncMock(return_value=[
        FeedbackTemplate(id=ObjectId(), teacher_id=mock_teacher.id, template_text="Formula missing")
    ])
    mock_find.return_value = mock_cursor

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    res = await get_feedback_templates(user=teacher_user)
    assert len(res["templates"]) == 1
    assert res["templates"][0] == "Formula missing"

@pytest.mark.asyncio
@patch("app.models.feedback_template.FeedbackTemplate.find_one", new_callable=AsyncMock)
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.feedback_template.FeedbackTemplate.insert", new_callable=AsyncMock)
async def test_add_feedback_template(mock_insert, mock_get_teacher, mock_find_one):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher
    mock_find_one.return_value = None

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    body = AddTemplateBody(template_text="Check calculations")
    
    res = await add_feedback_template(body=body, user=teacher_user)
    assert res["message"] == "Template added successfully"
    mock_insert.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.feedback_template.FeedbackTemplate.find_one", new_callable=AsyncMock)
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.feedback_template.FeedbackTemplate.delete", new_callable=AsyncMock)
async def test_delete_feedback_template(mock_delete, mock_get_teacher, mock_find_one):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    mock_template = FeedbackTemplate(id=ObjectId(), teacher_id=mock_teacher.id, template_text="Formula missing")
    mock_find_one.return_value = mock_template

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    res = await delete_feedback_template(template_text="Formula missing", user=teacher_user)
    assert res["message"] == "Template deleted successfully"
    mock_delete.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.question_paper.QuestionPaper.find")
@patch("app.models.evaluation.EvaluationResult.find")
@patch("app.models.audit_log.AuditLog.find")
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_get_my_grading_pattern(mock_get_teacher, mock_find_audit, mock_find_eval, mock_find_paper):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_teacher.user_id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    # Mock papers find
    mock_paper_cursor = MagicMock()
    mock_paper_cursor.to_list = AsyncMock(return_value=[
        QuestionPaper(id=ObjectId(), created_by=mock_teacher.id, subject="Physics", exam_name="Midterm")
    ])
    mock_find_paper.return_value = mock_paper_cursor

    # Mock evals find
    mock_eval_cursor = MagicMock()
    mock_eval_cursor.to_list = AsyncMock(return_value=[
        EvaluationResult(
            id=ObjectId(),
            student_name="Alice",
            paper_id=ObjectId(),
            answers={"q1": "A"},
            similarity_scores={"q1": 0.8},
            marks={"q1": 8.0},
            obtained_marks=8.0,
            total_marks=10.0,
            percentage=80.0,
            grade="B"
        )
    ])
    mock_find_eval.return_value = mock_eval_cursor

    # Mock audit find
    mock_audit_cursor = MagicMock()
    mock_audit_cursor.to_list = AsyncMock(return_value=[
        AuditLog(
            user_id=str(mock_teacher.user_id),
            action="override_marks",
            resource_type="evaluation",
            before_state={"marks": {"q1": 5.0}},
            after_state={"marks": {"q1": 8.0}}
        )
    ])
    mock_find_audit.return_value = mock_audit_cursor

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    res = await get_my_grading_pattern(user=teacher_user)
    assert "override_frequency" in res
    assert "subjects" in res

@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.find_one", new_callable=AsyncMock)
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
@patch("app.models.teacher.Teacher.find_one", new_callable=AsyncMock)
@patch("app.models.second_opinion.SecondOpinionRequest.insert", new_callable=AsyncMock)
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.create_notification", new_callable=AsyncMock)
async def test_create_second_opinion_request(mock_notify, mock_get_teacher, mock_insert, mock_find_teacher, mock_find_user, mock_find_eval):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_teacher.name = "Prof. Alice"
    mock_get_teacher.return_value = mock_teacher

    mock_eval = MagicMock()
    mock_eval.details = [{"id": "q1", "question": "Explain relativity", "student_answer": "Physics is fun"}]
    mock_find_eval.return_value = mock_eval

    mock_peer_user = MagicMock()
    mock_peer_user.id = ObjectId()
    mock_find_user.return_value = mock_peer_user

    mock_peer_teacher = MagicMock()
    mock_peer_teacher.id = ObjectId()
    mock_peer_teacher.name = "Dr. Bob"
    mock_find_teacher.return_value = mock_peer_teacher

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    body = SecondOpinionBody(
        evaluation_id=str(ObjectId()),
        question_number=1,
        question_id="q1",
        requested_to_email="bob@school.edu",
        message="Please check this"
    )

    res = await create_second_opinion_request(body=body, user=teacher_user)
    assert res["message"] == "Second opinion request sent successfully"
    mock_insert.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.teacher.Teacher.get", new_callable=AsyncMock)
@patch("app.models.second_opinion.SecondOpinionRequest.get", new_callable=AsyncMock)
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.create_notification", new_callable=AsyncMock)
async def test_respond_second_opinion(mock_notify, mock_get_teacher, mock_get_request, mock_get_peer_teacher):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    mock_req = MagicMock()
    mock_req.opinion = None
    mock_req.requested_to = mock_teacher.id
    mock_req.requested_by = ObjectId()
    mock_req.save = AsyncMock()
    mock_get_request.return_value = mock_req

    mock_peer = MagicMock()
    mock_peer.user_id = ObjectId()
    mock_get_peer_teacher.return_value = mock_peer

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    body = RespondOpinionBody(opinion="Looks correct to me")
    
    res = await respond_second_opinion(request_id=str(ObjectId()), body=body, user=teacher_user)
    assert res["message"] == "Opinion saved and peer notified."
    mock_req.save.assert_called_once()
    mock_notify.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.save", new_callable=AsyncMock)
async def test_save_annotations(mock_save, mock_find_one):
    mock_eval = EvaluationResult(
        id=ObjectId(),
        student_name="Charlie",
        paper_id=ObjectId(),
        answers={"q1": "A"},
        similarity_scores={"q1": 0.8},
        marks={"q1": 8.0},
        obtained_marks=8.0,
        total_marks=10.0,
        percentage=80.0,
        grade="B"
    )
    mock_find_one.return_value = mock_eval

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    body = AnnotationsBody(annotations={"q1": [{"x": 10, "y": 20, "text": "Good start"}]})

    res = await save_annotations(eval_id=str(mock_eval.id), body=body, user=teacher_user)
    assert res["message"] == "Annotations saved successfully"
    assert mock_eval.annotations == body.annotations
    mock_save.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.classroom.Classroom.find_one", new_callable=AsyncMock)
@patch("app.models.student.Student.find")
@patch("app.models.student.Student.save", new_callable=AsyncMock)
async def test_classroom_rollover_promote(mock_save, mock_find_students, mock_find_class):
    mock_class = MagicMock()
    mock_class.teacher_id = ObjectId()
    mock_class.subject_ids = []
    mock_class.save = AsyncMock()
    mock_find_class.return_value = mock_class

    mock_cursor = MagicMock()
    mock_cursor.to_list = AsyncMock(return_value=[
        Student(id=ObjectId(), user_id=ObjectId(), student_id="STU1", name="Sam", roll_number="1", email="sam@school.edu", class_id="Grade 10")
    ])
    mock_find_students.return_value = mock_cursor

    teacher_user = {"sub": "teacher_123", "role": "teacher"}
    body = RolloverBody(action="promote", target_class_name="Grade 11")

    res = await classroom_rollover(class_name="Grade 10", body=body, user=teacher_user)
    assert "Successfully promoted" in res["message"]
    mock_class.save.assert_called_once()
    mock_save.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.find_one", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.create_notification", new_callable=AsyncMock)
@patch("app.models.question_paper.QuestionPaper.get", new_callable=AsyncMock)
@patch("app.models.teacher.Teacher.get", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.save", new_callable=AsyncMock)
async def test_admin_moderate_evaluation(mock_save, mock_get_teacher, mock_get_paper, mock_notify, mock_find_eval):
    mock_eval = EvaluationResult(
        id=ObjectId(),
        student_name="Charlie",
        paper_id=ObjectId(),
        answers={"q1": "A"},
        similarity_scores={"q1": 0.8},
        marks={"q1": 8.0},
        obtained_marks=8.0,
        total_marks=10.0,
        percentage=80.0,
        grade="B"
    )
    mock_find_eval.return_value = mock_eval

    mock_paper = MagicMock()
    mock_paper.exam_name = "Finals"
    mock_paper.created_by = ObjectId()
    mock_get_paper.return_value = mock_paper

    mock_teacher = MagicMock()
    mock_teacher.user_id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    admin_user = {"sub": "admin_123", "role": "admin"}
    body = ModerationBody(moderation_status="concern_flagged", moderation_notes="Check Q2 marks")

    res = await moderate_evaluation(eval_id=str(mock_eval.id), body=body, user=admin_user)
    assert res["message"] == "Evaluation moderated successfully"
    mock_save.assert_called_once()
    mock_notify.assert_called_once()
