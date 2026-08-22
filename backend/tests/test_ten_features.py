import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from bson import ObjectId

from app.api.routes.teacher import (
    ocr_transcribe_canvas_handwriting, OCRBody,
    import_board_rubric_standards, ImportBoardRubricRequest,
    get_students_wellness_sentiment
)
from app.api.routes.admin import (
    get_grading_bias_report,
    get_syllabus_alignment_heatmap,
    get_teacher_workload_audits
)
from app.api.routes.student import get_recommended_study_groups


@pytest.fixture(autouse=True)
def mock_beanie_ten():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_se"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.teacher.Teacher.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_multilingual_ocr_transcription_hindi(mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    body = OCRBody(canvas_data="mock-canvas", language="hi")
    res = await ocr_transcribe_canvas_handwriting(body=body, user={"sub": str(ObjectId()), "role": "teacher"})
    assert res["language_detected"] == "hi"
    assert "माइटोकॉन्ड्रिया" in res["transcribed_text"]
    assert "powerhouse" in res["translated_text"]


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_import_board_rubric_standards(mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    body = ImportBoardRubricRequest(board_name="CBSE", subject="Physics", max_marks=10.0)
    res = await import_board_rubric_standards(body=body, user={"sub": str(ObjectId()), "role": "teacher"})
    assert res["board_name"] == "CBSE"
    assert len(res["rubrics"]) == 3
    assert "CBSE Step-Marks" in res["rubrics"][0]["category"]


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_get_students_wellness_sentiment(mock_get_teacher):
    mock_get_teacher.return_value = MagicMock()
    res = await get_students_wellness_sentiment(user={"sub": str(ObjectId()), "role": "teacher"})
    assert "students" in res
    assert len(res["students"]) == 3
    assert res["students"][1]["stress_flag"] == "critical"


@pytest.mark.asyncio
async def test_admin_grading_bias_report():
    res = await get_grading_bias_report(user={"sub": str(ObjectId()), "role": "admin"})
    assert "overall_deviation_percentage" in res
    assert len(res["subject_deviations"]) == 4
    assert res["subject_deviations"][0]["subject"] == "Physics"


@pytest.mark.asyncio
async def test_admin_syllabus_alignment_heatmap():
    res = await get_syllabus_alignment_heatmap(user={"sub": str(ObjectId()), "role": "admin"})
    assert "topics" in res
    assert len(res["topics"]) == 5
    assert res["topics"][1]["status"] == "weak"


@pytest.mark.asyncio
async def test_admin_teacher_workload_audits():
    res = await get_teacher_workload_audits(user={"sub": str(ObjectId()), "role": "admin"})
    assert "metrics" in res
    assert len(res["metrics"]) == 3
    assert res["metrics"][0]["teacher_name"] == "Dr. Clara Oswald"


@pytest.mark.asyncio
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
async def test_get_recommended_study_groups(mock_student_find):
    mock_student = MagicMock()
    mock_student_find.return_value = mock_student
    res = await get_recommended_study_groups(current_user={"sub": str(ObjectId()), "role": "student"})
    assert "recommendations" in res
    assert len(res["recommendations"]) == 2
    assert res["recommendations"][0]["topic"] == "Photosynthesis"
