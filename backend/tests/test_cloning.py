import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException
from app.api.routes.teacher import clone_question_paper
from app.models.question_paper import Question, QuestionPaper
from bson import ObjectId


@pytest.fixture(autouse=True)
def mock_beanie_settings():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock(spec=DocumentSettings)
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "users"
    
    with patch("app.models.question_paper.QuestionPaper.get_settings", return_value=mock_sett), \
         patch("app.models.question_paper.Question.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
@patch("app.models.question_paper.QuestionPaper.get", new_callable=AsyncMock)
@patch("app.models.question_paper.QuestionPaper.insert", new_callable=AsyncMock)
@patch("app.models.question_paper.Question.find")
@patch("app.models.question_paper.Question.insert", new_callable=AsyncMock)
async def test_clone_exam_blueprint_success(
    mock_q_ins, mock_q_find, mock_paper_ins, mock_paper_get, mock_get_teacher
):
    # Mock teacher profile
    mock_teacher = MagicMock()
    mock_teacher.id = ObjectId()
    mock_get_teacher.return_value = mock_teacher

    # Mock source paper
    mock_source = MagicMock()
    mock_source.id = ObjectId()
    mock_source.subject = "Chemistry"
    mock_source.exam_name = "Organic Chem 101"
    mock_source.pdf_path = "/path/to/pdf"
    mock_source.parent_visible = True
    mock_paper_get.return_value = mock_source

    # Mock source questions
    q1 = MagicMock()
    q1.question_text = "What is Benzene?"
    q1.marks = 5
    q1.reference_answer = "C6H6"
    q1.reference_notes_text = "Standard aromatic structure"
    q1.reference_notes_files = []
    q1.acceptable_variations = []
    
    mock_find_res = MagicMock()
    mock_find_res.to_list = AsyncMock(return_value=[q1])
    mock_q_find.return_value = mock_find_res

    res = await clone_question_paper(str(mock_source.id), user={"sub": "user_id", "role": "teacher"})

    assert res["message"] == "Question paper cloned successfully"
    mock_paper_ins.assert_called_once()
    mock_q_ins.assert_called_once()
