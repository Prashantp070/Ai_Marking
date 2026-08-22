import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.services.ai_provider_service import AIProviderService
from app.services.ai_evaluation_service import AIEvaluationService


@pytest.mark.asyncio
@patch("google.generativeai.GenerativeModel")
async def test_generate_feedback_gemini_success(mock_model_class):
    # Setup mock Gemini response
    mock_model = MagicMock()
    mock_response = MagicMock()
    mock_response.text = '{"feedback": "Gemini feedback.", "suggestions": ["Gemini suggest."]}'
    mock_model.generate_content_async = AsyncMock(return_value=mock_response)
    mock_model_class.return_value = mock_model

    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "gemini-dummy-key"
        mock_settings.GROQ_API_KEY = ""
        
        fb, sug, provider = await AIProviderService.generate_feedback_with_fallback(
            student_answer="A process is a program in execution.",
            reference_answer="A process is a program in execution.",
            max_marks=10.0,
            marks_obtained=10.0,
            mode="medium"
        )
        
        assert fb == "Gemini feedback."
        assert "Gemini suggest." in sug
        assert provider == "gemini"


@pytest.mark.asyncio
@patch("google.generativeai.GenerativeModel")
@patch("groq.AsyncGroq")
async def test_generate_feedback_gemini_fails_groq_success(mock_groq_class, mock_model_class):
    # Setup mock Gemini to fail (raise exception)
    mock_model = MagicMock()
    mock_model.generate_content_async = AsyncMock(side_effect=Exception("Rate limit exceeded"))
    mock_model_class.return_value = mock_model

    # Setup mock Groq response
    mock_groq_client = MagicMock()
    mock_choice = MagicMock()
    mock_choice.message.content = '{"feedback": "Groq feedback.", "suggestions": ["Groq suggest."]}'
    mock_completion = MagicMock()
    mock_completion.choices = [mock_choice]
    
    # We mock completions.create as an async function
    mock_groq_client.chat.completions.create = AsyncMock(return_value=mock_completion)
    mock_groq_class.return_value = mock_groq_client

    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "gemini-dummy-key"
        mock_settings.GROQ_API_KEY = "groq-dummy-key"
        
        fb, sug, provider = await AIProviderService.generate_feedback_with_fallback(
            student_answer="A process is a program in execution.",
            reference_answer="A process is a program in execution.",
            max_marks=10.0,
            marks_obtained=10.0,
            mode="medium"
        )
        
        assert fb == "Groq feedback."
        assert "Groq suggest." in sug
        assert provider == "groq"


@pytest.mark.asyncio
@patch("google.generativeai.GenerativeModel")
@patch("groq.AsyncGroq")
async def test_generate_feedback_all_fail(mock_groq_class, mock_model_class):
    # Mock Gemini fail
    mock_model = MagicMock()
    mock_model.generate_content_async = AsyncMock(side_effect=Exception("Gemini Down"))
    mock_model_class.return_value = mock_model

    # Mock Groq fail
    mock_groq_client = MagicMock()
    mock_groq_client.chat.completions.create = AsyncMock(side_effect=Exception("Groq Down"))
    mock_groq_class.return_value = mock_groq_client

    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "gemini-dummy-key"
        mock_settings.GROQ_API_KEY = "groq-dummy-key"
        
        fb, sug, provider = await AIProviderService.generate_feedback_with_fallback(
            student_answer="A process is a program in execution.",
            reference_answer="A process is a program in execution.",
            max_marks=10.0,
            marks_obtained=10.0,
            mode="medium"
        )
        
        assert fb is None
        assert sug is None
        assert provider == "local_fallback"


@pytest.mark.asyncio
@patch("google.generativeai.GenerativeModel")
@patch("groq.AsyncGroq")
async def test_ai_evaluation_service_handles_local_fallback(mock_groq_class, mock_model_class):
    # Force both AI APIs to fail to trigger evaluation local fallback
    mock_model = MagicMock()
    mock_model.generate_content_async = AsyncMock(side_effect=Exception("Gemini API Error"))
    mock_model_class.return_value = mock_model

    mock_groq_client = MagicMock()
    mock_groq_client.chat.completions.create = AsyncMock(side_effect=Exception("Groq API Error"))
    mock_groq_class.return_value = mock_groq_client

    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "gemini-dummy-key"
        mock_settings.GROQ_API_KEY = "groq-dummy-key"
        
        sim, marks, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
            student_answer="Lightweight process",
            reference_answer="A thread is a lightweight process.",
            max_marks=10.0,
            grading_mode="medium"
        )
        
        # Verify scores are still calculated successfully
        assert sim >= 0.0
        assert marks >= 0.0
        # Verify friendly fallback feedback message
        assert "AI feedback temporarily unavailable" in feedback
        assert metadata["ai_provider"] == "local_fallback"
