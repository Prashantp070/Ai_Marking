import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def mock_beanie_settings():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock(spec=DocumentSettings)
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "users"
    
    with patch("app.models.demo_request.DemoRequest.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.models.demo_request.DemoRequest.insert", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.send_email", new_callable=AsyncMock)
async def test_create_demo_request_success(mock_send_email, mock_insert):
    payload = {
        "institution_name": "MIT",
        "contact_name": "Dean Thomas",
        "contact_email": "dean@mit.edu",
        "institution_size": "Over 2000 students"
    }

    # Simulate FastAPI route call using test client
    response = client.post("/api/demo-request", json=payload)

    assert response.status_code == 200
    assert response.json()["message"] == "Demo request recorded successfully"
    mock_insert.assert_called_once()
    mock_send_email.assert_called_once_with(
        "sales@demo.edu",
        "New Demo Lead Captured",
        "Hello Team,\n\nA new demo request has been submitted:\n\nInstitution: MIT\nName: Dean Thomas\nEmail: dean@mit.edu\nSize: Over 2000 students\n\nPlease contact them immediately.\n"
    )
