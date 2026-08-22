import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime, timedelta
from app.services.digest_service import DigestService
from app.models.system_config import SystemConfig
from app.models.batch import Batch
from app.models.grade_dispute import GradeDispute
from app.models.ai_usage import AIProviderUsage
from app.models.plagiarism_report import PlagiarismReport
from app.models.teacher import Teacher


@pytest.fixture(autouse=True)
def mock_beanie_settings():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock(spec=DocumentSettings)
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "users"
    
    with patch("app.models.system_config.SystemConfig.get_settings", return_value=mock_sett), \
         patch("app.models.batch.Batch.get_settings", return_value=mock_sett), \
         patch("app.models.grade_dispute.GradeDispute.get_settings", return_value=mock_sett), \
         patch("app.models.ai_usage.AIProviderUsage.get_settings", return_value=mock_sett), \
         patch("app.models.plagiarism_report.PlagiarismReport.get_settings", return_value=mock_sett), \
         patch("app.models.teacher.Teacher.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.models.system_config.SystemConfig.find_one", new_callable=AsyncMock)
@patch("app.models.batch.Batch.find")
@patch("app.models.grade_dispute.GradeDispute.find")
@patch("app.models.plagiarism_report.PlagiarismReport.find")
@patch("app.models.ai_usage.AIProviderUsage.find_all")
@patch("app.models.teacher.Teacher.find_all")
@patch("app.services.notification_service.NotificationService.send_email", new_callable=AsyncMock)
async def test_compile_and_send_weekly_digest(
    mock_email, mock_teachers, mock_ai_usage, mock_plagiarism, mock_disputes, mock_batches, mock_config_find
):
    # Mock system config settings
    mock_config = MagicMock()
    mock_config.digest_frequency = "weekly"
    mock_config.digest_recipients = ["admin_test@demo.edu"]
    mock_config_find.return_value = mock_config

    # Mock counts
    mock_batches.return_value.count = AsyncMock(return_value=12)
    mock_disputes.return_value.count = AsyncMock(return_value=4)
    mock_plagiarism.return_value.count = AsyncMock(return_value=2)

    # Mock AI usage records
    d_str = datetime.utcnow().strftime("%Y-%m-%d")
    mock_usage = MagicMock()
    mock_usage.date = d_str
    mock_usage.gemini_calls = 50
    mock_usage.groq_calls = 30
    mock_usage.local_calls = 5
    
    mock_usage_list = MagicMock()
    mock_usage_list.to_list = AsyncMock(return_value=[mock_usage])
    mock_ai_usage.return_value = mock_usage_list

    # Mock empty teachers list to keep it simple
    mock_teachers_list = MagicMock()
    mock_teachers_list.to_list = AsyncMock(return_value=[])
    mock_teachers.return_value = mock_teachers_list

    await DigestService.send_periodic_digests("weekly")

    mock_email.assert_called_once()
    args, kwargs = mock_email.call_args
    assert kwargs["to_email"] == "admin_test@demo.edu"
    assert "System Configuration Center" in kwargs["subject"]
    assert "Batches Processed: 12" in kwargs["body"]
    assert "Gemini Provider Calls: 50" in kwargs["body"]
