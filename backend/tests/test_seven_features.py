import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime
from bson import ObjectId

from app.api.routes.teacher import (
    ocr_transcribe_canvas_handwriting, OCRBody,
    moderate_peer_review, ModeratePeerBody,
    generate_exam_blueprint_paper, BlueprintBody
)
from app.api.routes.student import (
    get_assigned_peer_reviews,
    submit_peer_review_grade, SubmitPeerReviewBody,
    get_adaptive_quizzes,
    submit_adaptive_quiz, SubmitAdaptiveQuizBody
)
from app.api.routes.parent import get_linked_student_progress_details
from app.models.peer_evaluation import PeerEvaluation
from app.models.exam_blueprint import ExamBlueprint
from app.models.revision_quiz import RevisionQuiz
from app.models.user import User
from app.models.student import Student
from app.models.assignment_submission import AssignmentSubmission


@pytest.fixture(autouse=True)
def mock_beanie_seven():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_se"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.peer_evaluation.PeerEvaluation.get_settings", return_value=mock_sett), \
         patch("app.models.exam_blueprint.ExamBlueprint.get_settings", return_value=mock_sett), \
         patch("app.models.revision_quiz.RevisionQuiz.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett), \
         patch("app.models.assignment_submission.AssignmentSubmission.get_settings", return_value=mock_sett), \
         patch("app.models.user.User.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_ocr_transcription(mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    body = OCRBody(canvas_data="base64string...")
    res = await ocr_transcribe_canvas_handwriting(body=body, user={"sub": str(ObjectId()), "role": "teacher"})
    assert "transcribed_text" in res
    assert res["confidence"] > 0.90


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.peer_evaluation.PeerEvaluation.find_one", new_callable=AsyncMock)
@patch("app.models.assignment_submission.AssignmentSubmission.get", new_callable=AsyncMock)
async def test_moderate_peer_review(mock_sub_get, mock_pe_find, mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    
    pe = PeerEvaluation(
        submission_id=ObjectId(),
        evaluator_student_id="STU_P1",
        marks={"q1": 10.0},
        comments="Nice work."
    )
    mock_pe_find.return_value = pe

    sub = AssignmentSubmission(
        assignment_id=ObjectId(),
        student_id="STU_S1",
        student_name="Test Student",
        submitted_answers={"q1": "Mitochondria"},
        status="submitted"
    )
    mock_sub_get.return_value = sub

    with patch("app.models.peer_evaluation.PeerEvaluation.save", new_callable=AsyncMock) as mock_pe_save, \
         patch("app.models.assignment_submission.AssignmentSubmission.save", new_callable=AsyncMock) as mock_sub_save:
        
        body = ModeratePeerBody(final_marks=12.5, override_reason="Stronger details.")
        res = await moderate_peer_review(
            sub_id=str(ObjectId()),
            body=body,
            user={"sub": str(ObjectId()), "role": "teacher"}
        )
        assert res["message"] == "Peer evaluation moderated successfully."
        assert pe.teacher_override_marks == 12.5
        assert sub.marks == 12.5
        assert sub.status == "approved"


@pytest.mark.asyncio
@patch("app.models.user.User.get", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.term_result.TermResult.find")
@patch("app.models.assignment_submission.AssignmentSubmission.find")
async def test_parent_student_progress(mock_sub_find, mock_res_find, mock_student_find, mock_parent_get):
    parent = User(
        name="Parent User",
        email="parent@test.com",
        password="hashed",
        role="parent",
        linked_student_id="STU_007"
    )
    parent.id = ObjectId()
    mock_parent_get.return_value = parent

    student = Student(
        student_id="STU_007",
        name="Child Student",
        email="child@test.com",
        roll_number="21",
        class_id="10-A",
        user_id=ObjectId()
    )
    mock_student_find.return_value = student

    # Results cursor mock
    res_cursor = MagicMock()
    res_cursor.to_list = AsyncMock(return_value=[])
    mock_res_find.return_value = res_cursor

    # Submissions cursor mock
    sub_cursor = MagicMock()
    sub_cursor.to_list = AsyncMock(return_value=[])
    mock_sub_find.return_value = sub_cursor

    res = await get_linked_student_progress_details(current_user={"sub": str(parent.id), "role": "parent"})
    assert res["student_name"] == "Child Student"
    assert res["class_id"] == "10-A"
    assert len(res["results"]) == 0
