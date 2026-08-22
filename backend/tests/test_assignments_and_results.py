import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from bson import ObjectId
from fastapi import HTTPException
from typing import Optional, List, Dict, Any

from app.api.routes.student import (
    get_student_assignments,
    submit_student_assignment,
    get_student_cumulative_results,
    SubmitAssignmentBody
)
from app.api.routes.teacher import (
    create_assignment,
    list_assignments,
    get_assignment_submissions,
    review_submission,
    get_class_term_results,
    save_class_term_results,
    CreateAssignmentBody,
    ReviewSubmissionBody,
    SaveTermResultsBody
)
from app.models.assignment import Assignment
from app.models.assignment_submission import AssignmentSubmission
from app.models.term_result import TermResult
from app.models.student import Student

@pytest.fixture(autouse=True)
def mock_beanie_settings():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_collection"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.assignment.Assignment.get_settings", return_value=mock_sett), \
         patch("app.models.assignment_submission.AssignmentSubmission.get_settings", return_value=mock_sett), \
         patch("app.models.term_result.TermResult.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett):
        yield

@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.assignment.Assignment.insert", new_callable=AsyncMock)
async def test_create_assignment(mock_insert, mock_get_teacher):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    body = CreateAssignmentBody(
        title="Physics Homework 1",
        description="Solve questions 1 to 5",
        class_id="Grade 10",
        subject_id="Physics",
        due_date=datetime.utcnow()
    )
    
    teacher_user = {"sub": str(ObjectId()), "role": "teacher"}
    res = await create_assignment(body=body, user=teacher_user)
    assert res["message"] == "Assignment created successfully"
    mock_insert.assert_called_once()

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.assignment.Assignment.find")
@patch("app.models.assignment_submission.AssignmentSubmission.find_one", new_callable=AsyncMock)
async def test_student_get_assignments(mock_find_sub, mock_find_ass, mock_find_student):
    mock_student = MagicMock()
    mock_student.student_id = "STU101"
    mock_student.class_id = "Grade 10"
    mock_find_student.return_value = mock_student

    mock_ass_cursor = MagicMock()
    mock_ass_cursor.to_list = AsyncMock(return_value=[
        Assignment(
            id=ObjectId(),
            title="Physics HW",
            description="Gravity",
            class_id="Grade 10",
            subject_id="Physics",
            teacher_id=ObjectId(),
            due_date=datetime.utcnow()
        )
    ])
    mock_find_ass.return_value = mock_ass_cursor
    mock_find_sub.return_value = None

    student_user = {"sub": str(ObjectId()), "role": "student"}
    res = await get_student_assignments(current_user=student_user)
    assert len(res) == 1
    assert res[0]["title"] == "Physics HW"
    assert res[0]["submission"] is None

@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.assignment.Assignment.get", new_callable=AsyncMock)
@patch("app.models.assignment_submission.AssignmentSubmission.find_one", new_callable=AsyncMock)
@patch("app.models.assignment_submission.AssignmentSubmission.insert", new_callable=AsyncMock)
async def test_student_submit_assignment(mock_insert, mock_find_sub, mock_get_ass, mock_find_student):
    mock_student = MagicMock()
    mock_student.student_id = "STU101"
    mock_student.class_id = "Grade 10"
    mock_student.name = "Alice"
    mock_find_student.return_value = mock_student

    mock_ass = MagicMock()
    mock_ass.id = ObjectId()
    mock_ass.class_id = "Grade 10"
    mock_get_ass.return_value = mock_ass

    mock_find_sub.return_value = None

    body = SubmitAssignmentBody(
        submission_text="My gravity notes...",
        file_name="gravity.pdf"
    )

    student_user = {"sub": str(ObjectId()), "role": "student"}
    res = await submit_student_assignment(assignment_id=str(mock_ass.id), body=body, current_user=student_user)
    assert res["message"] == "Assignment submitted successfully"
    mock_insert.assert_called_once()

@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.assignment_submission.AssignmentSubmission.get", new_callable=AsyncMock)
async def test_teacher_review_submission(mock_get_sub, mock_get_teacher):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    mock_sub = MagicMock()
    mock_sub.save = AsyncMock()
    mock_get_sub.return_value = mock_sub

    body = ReviewSubmissionBody(
        status="approved",
        marks=95.0,
        feedback="Excellent reasoning!"
    )

    teacher_user = {"sub": str(ObjectId()), "role": "teacher"}
    res = await review_submission(submission_id=str(ObjectId()), body=body, user=teacher_user)
    assert res["message"] == "Submission successfully approved"
    mock_sub.save.assert_called_once()

@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.term_result.TermResult.find_one", new_callable=AsyncMock)
async def test_teacher_save_term_results(mock_find_result, mock_find_student, mock_get_teacher):
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    mock_student = MagicMock()
    mock_student.name = "Bob"
    mock_student.roll_number = "12"
    mock_find_student.return_value = mock_student

    mock_result = MagicMock()
    mock_result.marks = {}
    mock_result.max_marks = {}
    mock_result.save = AsyncMock()
    mock_find_result.return_value = mock_result

    body = SaveTermResultsBody(
        exam_type="sessional_1",
        max_marks=50.0,
        student_marks={"STU102": 45.0}
    )

    teacher_user = {"sub": str(ObjectId()), "role": "teacher"}
    res = await save_class_term_results(class_name="CS-A", subject_id="DSA", body=body, user=teacher_user)
    assert res["message"] == "Term results updated successfully"
    mock_result.save.assert_called_once()
    assert mock_result.marks["sessional_1"] == 45.0
