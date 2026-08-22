import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from fastapi import HTTPException
from app.api.routes.student import (
    get_my_exams,
    get_my_exam_detail,
    raise_student_dispute,
    StudentDisputeRequest,
    get_my_class_roster,
    get_my_profile,
    update_my_profile,
    join_student_dispute,
    StudentProfileUpdateRequest,
    StudentJoinDisputeRequest,
    get_my_subject_wise_analytics,
    download_student_report_pdf,
    get_my_notifications,
    mark_notification_as_read,
    get_my_calendar_schedule,
    get_my_syllabus_materials
)
from app.models.student import Student
from app.models.evaluation import EvaluationResult
from app.models.question_paper import QuestionPaper
from app.models.grade_dispute import GradeDispute
from app.models.user import User
from bson import ObjectId


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.find")
@patch("app.models.question_paper.QuestionPaper.get", new_callable=AsyncMock)
async def test_get_my_exams_scoping(mock_paper_get, mock_find_evals, mock_student_find):
    # Verify that get_my_exams properly returns list of exams
    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student_find.return_value = mock_student

    mock_evals = MagicMock()
    mock_evals.to_list = AsyncMock(return_value=[
        MagicMock(id="ev_1", paper_id=ObjectId(), obtained_marks=80, total_marks=100, percentage=80, grade="A", status="completed", created_at=MagicMock())
    ])
    mock_find_evals.return_value = mock_evals

    # Mock QuestionPaper get
    mock_paper = MagicMock()
    mock_paper.exam_name = "Mock Semester Exam"
    mock_paper.subject = "Computer Science"
    mock_paper.parent_visible = True
    mock_paper_get.return_value = mock_paper

    res = await get_my_exams(current_user={"sub": str(ObjectId()), "role": "student"})
    assert len(res) == 1
    assert res[0]["percentage"] == 80
    assert res[0]["exam_name"] == "Mock Semester Exam"


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
@patch("app.models.grade_dispute.GradeDispute.find")
async def test_dispute_quota_exceeded(mock_find_disputes, mock_eval_get, mock_student_find):
    # Verify that a student cannot raise a dispute if they have 5 open disputes
    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student_find.return_value = mock_student

    # Target evaluation to raise dispute on
    mock_target_ev = MagicMock()
    mock_target_ev.id = ObjectId()
    mock_target_ev.student_id = "STU_101"
    mock_eval_get.return_value = mock_target_ev

    # Mock 5 existing open disputes
    mock_open_disputes = [
        MagicMock(id=ObjectId(), evaluation_id="ev_existing", question_number=1, status="open") for _ in range(5)
    ]
    mock_find_result = MagicMock()
    mock_find_result.to_list = AsyncMock(return_value=mock_open_disputes)
    mock_find_disputes.return_value = mock_find_result

    # Mock that each of those 5 disputes belongs to STU_101 when resolved
    mock_existing_ev = MagicMock()
    mock_existing_ev.student_id = "STU_101"
    
    # We patch EvaluationResult.get to return mock_existing_ev for the loops, and target ev first
    async def mock_get_ev_side_effect(ev_id):
        if ev_id == mock_target_ev.id:
            return mock_target_ev
        return mock_existing_ev
    mock_eval_get.side_effect = mock_get_ev_side_effect

    payload = StudentDisputeRequest(
        evaluation_id=str(mock_target_ev.id),
        question_number=2,
        reason="Marks should be higher"
    )

    with pytest.raises(HTTPException) as exc_info:
        await raise_student_dispute(payload, current_user={"sub": str(ObjectId()), "role": "student"})
        
    assert exc_info.value.status_code == 400
    assert "Dispute quota exceeded" in exc_info.value.detail


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.student.Student.find")
async def test_get_my_class_roster(mock_student_find_many, mock_student_find_one):
    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student.class_id = "Class-X"
    mock_student_find_one.return_value = mock_student

    mock_student_2 = MagicMock()
    mock_student_2.name = "Alice"
    mock_student_2.roll_number = "1"
    
    mock_find_result = MagicMock()
    mock_find_result.to_list = AsyncMock(return_value=[mock_student_2])
    mock_student_find_many.return_value = mock_find_result

    res = await get_my_class_roster(current_user={"sub": str(ObjectId()), "role": "student"})
    assert res["class_name"] == "Class-X"
    assert len(res["students"]) == 1
    assert res["students"][0]["name"] == "Alice"

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.user.User.get", new_callable=AsyncMock)
async def test_get_my_profile(mock_user_get, mock_student_find_one):
    mock_student = MagicMock()
    mock_student.name = "Elena"
    mock_student.student_id = "STU_101"
    mock_student.email = "elena@stu.edu"
    mock_student.class_id = "Class-X"
    mock_student.roll_number = "10"
    mock_student.user_id = ObjectId()
    mock_student.forced_password_change = False
    mock_student_find_one.return_value = mock_student

    mock_user = MagicMock()
    mock_user_get.return_value = mock_user

    res = await get_my_profile(current_user={"sub": str(ObjectId()), "role": "student"})
    assert res["name"] == "Elena"
    assert res["email"] == "elena@stu.edu"
    assert res["student_id"] == "STU_101"

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.user.User.get", new_callable=AsyncMock)
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
async def test_update_my_profile(mock_user_find_one, mock_user_get, mock_student_find_one):
    mock_student = MagicMock()
    mock_student.name = "Elena"
    mock_student.student_id = "STU_101"
    mock_student.email = "elena@stu.edu"
    mock_student.save = AsyncMock()
    mock_student_find_one.return_value = mock_student

    mock_user = MagicMock()
    mock_user.email = "elena@stu.edu"
    mock_user.save = AsyncMock()
    mock_user_get.return_value = mock_user

    mock_user_find_one.return_value = None  # No email conflict

    payload = StudentProfileUpdateRequest(
        email="new_elena@stu.edu"
    )

    res = await update_my_profile(payload, current_user={"sub": str(ObjectId()), "role": "student"})
    assert res["email"] == "new_elena@stu.edu"
    assert mock_user.email == "new_elena@stu.edu"
    assert mock_student.email == "new_elena@stu.edu"

from app.services.export_service import ExportService

@pytest.mark.asyncio
@patch("app.models.student.Student.find")
async def test_generate_roster_pdf(mock_student_find):
    mock_student = MagicMock()
    mock_student.name = "Elena"
    mock_student.roll_number = "10"
    mock_student.student_id = "Class-X_10"
    mock_student.forced_password_change = True
    mock_student.temp_password = "temp_pass"
    
    mock_find_result = MagicMock()
    mock_find_result.to_list = AsyncMock(return_value=[mock_student])
    mock_student_find.return_value = mock_find_result

    pdf_content = await ExportService.generate_roster_pdf("Class-X")
    assert isinstance(pdf_content, bytes)
    assert len(pdf_content) > 0


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.find")
@patch("app.models.question_paper.QuestionPaper.get", new_callable=AsyncMock)
async def test_get_my_subject_wise_analytics(mock_qp_get, mock_eval_find, mock_student_find):
    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student_find.return_value = mock_student

    mock_eval = MagicMock()
    mock_eval.paper_id = ObjectId()
    mock_eval.percentage = 80.0
    
    mock_find_res = MagicMock()
    mock_find_res.to_list = AsyncMock(return_value=[mock_eval])
    mock_eval_find.return_value = mock_find_res

    mock_qp = MagicMock()
    mock_qp.subject = "Math"
    mock_qp_get.return_value = mock_qp

    res = await get_my_subject_wise_analytics(current_user={"sub": str(ObjectId()), "role": "student"})
    assert len(res) == 1
    assert res[0]["subject"] == "Math"
    assert res[0]["average_score"] == 80.0

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
@patch("app.services.export_service.ExportService.generate_student_pdf_report", new_callable=AsyncMock)
async def test_download_student_report_pdf(mock_gen_pdf, mock_eval_get, mock_student_find):
    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student_find.return_value = mock_student

    mock_eval = MagicMock()
    mock_eval.student_id = "STU_101"
    mock_eval_get.return_value = mock_eval

    mock_gen_pdf.return_value = b"PDF_REPORT_CARD"

    res = await download_student_report_pdf(evaluation_id=str(ObjectId()), current_user={"sub": str(ObjectId()), "role": "student"})
    assert res.body == b"PDF_REPORT_CARD"

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.notification.Notification.find")
@patch("app.models.announcement.Announcement.find")
async def test_get_my_notifications(mock_announcement_find, mock_notif_find, mock_student_find):
    mock_student = MagicMock()
    mock_student.user_id = ObjectId()
    mock_student.class_id = "Class-A"
    mock_student_find.return_value = mock_student

    mock_n = MagicMock()
    mock_n.id = ObjectId()
    mock_n.title = "Targeted Alert"
    mock_n.message = "Msg"
    mock_n.type = "info"
    mock_n.is_read = False
    mock_n.created_at = datetime.utcnow()
    
    mock_n_find_res = MagicMock()
    mock_n_find_res.to_list = AsyncMock(return_value=[mock_n])
    mock_notif_find.return_value = mock_n_find_res

    mock_a = MagicMock()
    mock_a.id = ObjectId()
    mock_a.title = "Class Announcement"
    mock_a.message = "Msg 2"
    mock_a.created_by_role = "teacher"
    mock_a.created_by_name = "Teacher A"
    mock_a.attachment_path = None
    mock_a.attachment_name = None
    mock_a.is_calendar_event = False
    mock_a.event_date = None
    mock_a.created_at = datetime.utcnow()

    mock_a_find_res = MagicMock()
    mock_a_find_res.to_list = AsyncMock(return_value=[mock_a])
    mock_announcement_find.return_value = mock_a_find_res

    res = await get_my_notifications(current_user={"sub": str(ObjectId()), "role": "student"})
    assert len(res) == 2
    assert any(x["title"] == "Targeted Alert" for x in res)
    assert any(x["title"] == "Class Announcement" for x in res)

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.notification.Notification.get", new_callable=AsyncMock)
async def test_mark_notification_as_read(mock_notif_get, mock_student_find):
    mock_student = MagicMock()
    mock_student.user_id = "USER_123"
    mock_student_find.return_value = mock_student

    mock_n = MagicMock()
    mock_n.user_id = "USER_123"
    mock_n.is_read = False
    mock_n.save = AsyncMock()
    mock_notif_get.return_value = mock_n

    res = await mark_notification_as_read(notification_id=str(ObjectId()), current_user={"sub": str(ObjectId()), "role": "student"})
    assert res["message"] == "Notification marked as read"
    assert mock_n.is_read is True

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.question_paper.QuestionPaper.find")
@patch("app.models.announcement.Announcement.find")
async def test_get_my_calendar_schedule(mock_announcement_find, mock_qp_find, mock_student_find):
    mock_student = MagicMock()
    mock_student.class_id = "Class-A"
    mock_student_find.return_value = mock_student

    mock_qp = MagicMock()
    mock_qp.exam_name = "Final Exam"
    mock_qp.exam_date = datetime.utcnow()
    mock_qp.subject = "Science"
    
    mock_qp_find_res = MagicMock()
    mock_qp_find_res.to_list = AsyncMock(return_value=[mock_qp])
    mock_qp_find.return_value = mock_qp_find_res

    mock_a = MagicMock()
    mock_a.title = "Lab Day"
    mock_a.event_date = datetime.utcnow()
    mock_a.message = "Don't forget lab coats"
    
    mock_a_find_res = MagicMock()
    mock_a_find_res.to_list = AsyncMock(return_value=[mock_a])
    mock_announcement_find.return_value = mock_a_find_res

    res = await get_my_calendar_schedule(current_user={"sub": str(ObjectId()), "role": "student"})
    assert len(res) == 2
    assert any(x["title"] == "Final Exam" for x in res)
    assert any(x["title"] == "Lab Day" for x in res)

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.classroom.Classroom.find_one", new_callable=AsyncMock)
@patch("app.models.syllabus_material.SyllabusMaterial.find")
async def test_get_my_syllabus_materials(mock_syllabus_find, mock_classroom_find, mock_student_find):
    mock_student = MagicMock()
    mock_student.class_id = "Class-A"
    mock_student_find.return_value = mock_student

    mock_classroom = MagicMock()
    mock_classroom.subject_ids = ["Math"]
    mock_classroom_find.return_value = mock_classroom

    mock_m = MagicMock()
    mock_m.id = ObjectId()
    mock_m.title = "Math Syllabus"
    mock_m.subject = "Math"
    mock_m.file_name = "syllabus.pdf"
    mock_m.file_path = "uploads/syllabus.pdf"
    mock_m.teacher_name = "Dr. Math"
    mock_m.created_at = datetime.utcnow()

    mock_m_find_res = MagicMock()
    mock_m_find_res.to_list = AsyncMock(return_value=[mock_m])
    mock_syllabus_find.return_value = mock_m_find_res

    res = await get_my_syllabus_materials(current_user={"sub": str(ObjectId()), "role": "student"})
    assert len(res) == 1
    assert res[0]["title"] == "Math Syllabus"
