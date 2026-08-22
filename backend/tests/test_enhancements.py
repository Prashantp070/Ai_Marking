import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.services.ai_evaluation_service import AIEvaluationService
from app.services.ai_provider_service import AIProviderService


@pytest.mark.asyncio
async def test_evaluate_answer_with_acceptable_variations():
    # If student matches variation better than reference answer, it should score higher
    ans = "A thread is a lightweight process."
    ref = "A thread is a single sequential flow of control within a program."
    variations = ["A lightweight process or unit of execution."]
    
    sim, marks, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
        student_answer=ans,
        reference_answer=ref,
        max_marks=10,
        grading_mode="medium",
        acceptable_variations=variations
    )
    
    # It should compute a high similarity match due to matching the variation
    assert sim > 0.60
    assert marks > 0.0


@pytest.mark.asyncio
async def test_evaluate_answer_confidence_levels():
    # Exact match -> high confidence
    ans = "A process is a program in execution."
    ref = "A process is a program in execution."
    
    _, _, _, _, metadata = await AIEvaluationService.evaluate_answer(
        student_answer=ans,
        reference_answer=ref,
        max_marks=10,
        grading_mode="medium"
    )
    assert metadata["confidence_level"] == "high"
    assert metadata["flagged_for_review"] is False

    # Low match -> low confidence, flagged for review
    ans_bad = "Something completely unrelated."
    _, _, _, _, metadata_bad = await AIEvaluationService.evaluate_answer(
        student_answer=ans_bad,
        reference_answer=ref,
        max_marks=10,
        grading_mode="medium"
    )
    assert metadata_bad["confidence_level"] == "low"
    assert metadata_bad["flagged_for_review"] is True


@pytest.mark.asyncio
@patch("app.models.ai_usage.AIProviderUsage.save")
@patch("app.models.ai_usage.AIProviderUsage.find_one", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.create_notification", new_callable=AsyncMock)
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
async def test_ai_usage_logging_and_alerts(mock_user, mock_notify, mock_find, mock_save):
    # Setup mocks for AI usage logging
    mock_usage = MagicMock()
    mock_usage.gemini_calls = 79
    mock_usage.save = AsyncMock()
    mock_find.return_value = mock_usage
    
    mock_admin = MagicMock()
    mock_admin.id = "admin_id"
    mock_admin.email = "admin@demo.edu"
    mock_user.return_value = mock_admin
    
    # Increment Gemini call to 80 (which triggers 80% warning alert when DAILY_LIMIT is 100)
    with patch("app.services.ai_provider_service.settings") as mock_settings:
        mock_settings.DAILY_GEMINI_LIMIT = 100
        mock_settings.DAILY_GROQ_LIMIT = 50
        
        await AIProviderService.log_provider_call("gemini")
        
        # Verify increment
        assert mock_usage.gemini_calls == 80
        mock_usage.save.assert_called_once()
        
        # Verify warning alert was sent
        mock_notify.assert_called_once()
        assert "Warning" in mock_notify.call_args[1]["message"]
