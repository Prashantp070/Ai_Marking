import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
from bson import ObjectId

from app.main import app
from app.api.routes.teacher import generate_rubric_criteria, RubricGenerateRequest
from app.api.routes.parent import update_parent_digest_settings, ParentSettingsUpdateRequest
from app.services.plagiarism_detection_service import PlagiarismDetectionService

client = TestClient(app)

@pytest.fixture(autouse=True)
def mock_beanie_suggestions():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock()
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "mock_se"
    mock_sett.class_id = None
    mock_sett.union_doc = None
    mock_sett.use_cache = False
    
    with patch("app.models.system_config.SystemConfig.get_settings", return_value=mock_sett), \
         patch("app.models.user.User.get_settings", return_value=mock_sett), \
         patch("app.models.plagiarism_report.PlagiarismReport.get_settings", return_value=mock_sett), \
         patch("app.models.evaluation.EvaluationResult.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.api.routes.teacher.get_teacher", new_callable=AsyncMock)
async def test_generate_rubric_criteria_endpoint(mock_get_teacher):
    # Mock teacher check
    mock_teacher = MagicMock()
    mock_get_teacher.return_value = mock_teacher

    body = RubricGenerateRequest(subject="Physics", topic="Projectile Motion", max_marks=10.0)
    res = await generate_rubric_criteria(body=body, user={"sub": str(ObjectId()), "role": "teacher"})
    assert "rubrics" in res
    assert len(res["rubrics"]) == 3
    assert res["rubrics"][0]["category"] == "Conceptual Understanding"


@pytest.mark.asyncio
@patch("app.models.plagiarism_report.PlagiarismReport.find_one", new_callable=AsyncMock)
@patch("app.models.system_config.SystemConfig.find_one", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.find")
async def test_plagiarism_exclusion_preprocessor(mock_find, mock_get, mock_config_find, mock_report_find_one):
    # Mock Config
    mock_cfg = MagicMock()
    mock_cfg.plagiarism_exclude_quotes = True
    mock_cfg.plagiarism_min_words = 15
    mock_config_find.return_value = mock_cfg
    
    # Mock report find_one to return a mock report
    mock_report = MagicMock()
    mock_report.save = AsyncMock()
    mock_report_find_one.return_value = mock_report

    # Mock evaluation source
    mock_ev = MagicMock()
    mock_ev.paper_id = "test-paper"
    # Source answers
    mock_ev.answers = {
        "q1": 'This is a very long text to satisfy word count limit constraints so we can verify if the preprocessor works correctly.',
        "q2": 'short' # below 15 words -> should get filtered out
    }
    mock_get.return_value = mock_ev

    # Mock peer list cursor
    mock_peer = MagicMock()
    mock_peer.id = ObjectId()
    mock_peer.student_name = "Peer Student"
    mock_peer.answers = {
        "q1": 'This is a very long text to satisfy word count limit constraints so we can verify if the preprocessor works correctly.',
        "q2": 'short'
    }

    mock_cursor = MagicMock()
    mock_cursor.to_list = AsyncMock(return_value=[mock_peer])
    mock_find.return_value = mock_cursor

    report = await PlagiarismDetectionService.build_report(
        evaluation_id=str(ObjectId()),
        student_id="STU1",
        exam_id="EXAM1"
    )
    # Check that comparison was performed on valid length records
    assert len(report["peer_matches"]) == 1


@pytest.mark.asyncio
@patch("app.models.user.User.get", new_callable=AsyncMock)
async def test_update_parent_digest_settings(mock_user_get):
    mock_parent = MagicMock()
    mock_parent.digest_day_of_week = "Sunday"
    mock_parent.warning_threshold = 50.0
    mock_parent.save = AsyncMock()
    mock_user_get.return_value = mock_parent

    body = ParentSettingsUpdateRequest(digest_day_of_week="Friday", warning_threshold=65.0)
    res = await update_parent_digest_settings(body=body, current_user={"sub": str(ObjectId()), "role": "parent"})
    assert res["message"] == "Parent preferences updated successfully."
    assert mock_parent.digest_day_of_week == "Friday"
    assert mock_parent.warning_threshold == 65.0


def test_websocket_connection_endpoint():
    with client.websocket_connect(f"/ws/alerts/{str(ObjectId())}") as websocket:
        websocket.send_text("hello-socket")
        data = websocket.receive_json()
        assert data["type"] == "pong"
        assert data["data"] == "hello-socket"
