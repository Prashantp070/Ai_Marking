import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.services.ai_evaluation_service import (
    AIEvaluationService,
    calculate_keyword_similarity,
    calculate_semantic_similarity,
    calculate_grade
)


def test_calculate_keyword_similarity():
    sim = calculate_keyword_similarity("process thread deadlock", "process thread memory leak")
    # Tokens: process, thread, deadlock (3) vs process, thread, memory, leak (4)
    # Overlap: process, thread (2). Ratio: 2 / 4 = 0.50
    assert sim == 0.50


def test_calculate_grade():
    assert calculate_grade(95) == "A"
    assert calculate_grade(75) == "B"
    assert calculate_grade(60) == "C"
    assert calculate_grade(45) == "D"
    assert calculate_grade(30) == "F"


@pytest.mark.asyncio
async def test_evaluate_answer_strict_success():
    # Strict mode with exact match
    ans = "A process is a program in execution."
    ref = "A process is a program in execution."
    
    sim, marks, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
        student_answer=ans,
        reference_answer=ref,
        max_marks=10,
        grading_mode="strict"
    )
    
    assert sim >= 0.90
    assert marks == 10.0
    assert "excellent" in feedback.lower() or feedback


@pytest.mark.asyncio
async def test_evaluate_answer_strict_fail():
    # Strict mode with partial match should return 0 marks
    ans = "A process is lightweight."
    ref = "A process is an instance of a program in execution containing resources and threads."
    
    sim, marks, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
        student_answer=ans,
        reference_answer=ref,
        max_marks=10,
        grading_mode="strict"
    )
    
    assert marks == 0.0
    assert len(suggestions) > 0


@pytest.mark.asyncio
@patch("app.services.ai_provider_service.AIProviderService.log_provider_call", new_callable=AsyncMock)
@patch("google.generativeai.GenerativeModel")
async def test_evaluate_answer_with_mocked_gemini(mock_model_class, mock_log):
    # Setup mock Gemini response
    mock_model = MagicMock()
    mock_response = MagicMock()
    mock_response.text = '{"feedback": "Nice job.", "suggestions": ["Add more details."]}'
    mock_model.generate_content_async = AsyncMock(return_value=mock_response)
    mock_model_class.return_value = mock_model

    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "dummy-key"
        
        sim, marks, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
            student_answer="This is a test answer.",
            reference_answer="This is a test answer.",
            max_marks=10,
            grading_mode="medium"
        )
        
        assert feedback == "Nice job."
        assert "Add more details." in suggestions
