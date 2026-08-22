import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException
from app.api.routes.auth import login, change_password
from app.api.routes.admin import create_student, bulk_add_students
from app.schemas.user import UserLogin, ChangePasswordRequest, StudentCreateRequest
from app.models.user import User
from app.models.student import Student


@pytest.fixture(autouse=True)
def mock_beanie_settings():
    from beanie.odm.documents import DocumentSettings
    mock_sett = MagicMock(spec=DocumentSettings)
    mock_sett.pymongo_collection = MagicMock()
    mock_sett.name = "users"
    
    with patch("app.models.user.User.get_settings", return_value=mock_sett), \
         patch("app.models.student.Student.get_settings", return_value=mock_sett):
        yield


@pytest.mark.asyncio
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.api.routes.auth.verify_password")
@patch("app.api.routes.auth.create_access_token")
async def test_student_login_success(mock_create_token, mock_verify, mock_student_find, mock_user_find):
    # Mock successful student login
    mock_user = MagicMock()
    mock_user.id = "user_id_1"
    mock_user.email = "student@demo.edu"
    mock_user.password = "hashed_pass"
    mock_user.role = "student"
    mock_user.name = "Student Name"
    mock_user.save = AsyncMock()
    mock_user_find.return_value = mock_user

    mock_student = MagicMock()
    mock_student.student_id = "STU_101"
    mock_student.forced_password_change = True
    mock_student_find.return_value = mock_student

    mock_verify.return_value = True
    mock_create_token.return_value = "mock_jwt_token"

    creds = UserLogin(email="student@demo.edu", password="password", role="student")
    res = await login(creds)

    assert res.access_token == "mock_jwt_token"
    assert res.user.forced_password_change is True
    mock_student_find.assert_called_once()


@pytest.mark.asyncio
@patch("app.models.user.User.get", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.api.routes.auth.verify_password")
@patch("app.api.routes.auth.get_password_hash")
async def test_student_change_password(mock_hash, mock_verify, mock_student_find, mock_user_get):
    # Mock password change clearing forced flag
    mock_user = MagicMock()
    mock_user.id = "user_id_1"
    mock_user.password = "old_hashed_pass"
    mock_user.role = "student"
    mock_user.save = AsyncMock()
    mock_user_get.return_value = mock_user

    mock_student = MagicMock()
    mock_student.forced_password_change = True
    mock_student.save = AsyncMock()
    mock_student_find.return_value = mock_student

    mock_verify.return_value = True
    mock_hash.return_value = "new_hashed_pass"

    payload = ChangePasswordRequest(old_password="old_pass", new_password="new_pass")
    current_user = {"sub": "user_id_1", "role": "student"}
    
    res = await change_password(payload, current_user)
    assert res["message"] == "Password changed successfully"
    assert mock_student.forced_password_change is False
    mock_student.save.assert_called_once()


@pytest.mark.asyncio
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.user.User.insert", new_callable=AsyncMock)
@patch("app.models.student.Student.insert", new_callable=AsyncMock)
@patch("app.services.notification_service.NotificationService.send_email", new_callable=AsyncMock)
async def test_create_single_student(mock_email, mock_student_ins, mock_user_ins, mock_student_find, mock_user_find):
    mock_user_find.return_value = None
    mock_student_find.return_value = None

    payload = StudentCreateRequest(
        name="Single Student",
        email="single@demo.edu",
        class_id="Class A",
        roll_number="R001"
    )

    res = await create_student(payload, user={"role": "teacher"})
    assert res["name"] == "Single Student"
    assert res["student_id"] == "STU_R001"
    mock_user_ins.assert_called_once()
    mock_student_ins.assert_called_once()
    mock_email.assert_called_once()


@pytest.mark.asyncio
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
@patch("app.models.student.Student.find_one", new_callable=AsyncMock)
@patch("app.models.user.User.get", new_callable=AsyncMock)
@patch("app.api.routes.auth.verify_password")
@patch("app.api.routes.auth.create_access_token")
async def test_student_login_via_roll_number(mock_create_token, mock_verify, mock_user_get, mock_student_find, mock_user_find):
    # Mock search by email returns None
    mock_user_find.return_value = None

    # Mock search by student_id finds the student
    mock_student = MagicMock()
    mock_student.user_id = "user_id_1"
    mock_student.student_id = "STU_R001"
    mock_student.forced_password_change = False
    mock_student_find.return_value = mock_student

    # Mock User.get finds the user
    mock_user = MagicMock()
    mock_user.id = "user_id_1"
    mock_user.email = "student@demo.edu"
    mock_user.password = "hashed_pass"
    mock_user.role = "student"
    mock_user.name = "Student Name"
    mock_user.save = AsyncMock()
    mock_user_get.return_value = mock_user

    mock_verify.return_value = True
    mock_create_token.return_value = "mock_jwt_token"

    creds = UserLogin(email="STU_R001", password="password", role="student")
    res = await login(creds)

    assert res.access_token == "mock_jwt_token"
    assert res.user.forced_password_change is False
    mock_student_find.assert_any_call({"student_id": "STU_R001"})


@pytest.mark.asyncio
@patch("app.models.user.User.find_one", new_callable=AsyncMock)
@patch("app.api.routes.auth.verify_password")
async def test_student_login_lockout_check(mock_verify, mock_user_find):
    from datetime import datetime, timedelta
    from fastapi import HTTPException
    # Mock user locked out
    mock_user = MagicMock()
    mock_user.id = "user_id_1"
    mock_user.email = "student@demo.edu"
    mock_user.password = "hashed_pass"
    mock_user.role = "student"
    mock_user.locked_until = datetime.utcnow() + timedelta(minutes=10)
    mock_user_find.return_value = mock_user

    creds = UserLogin(email="student@demo.edu", password="password", role="student")
    with pytest.raises(HTTPException) as exc_info:
        await login(creds)
    
    assert exc_info.value.status_code == 400
    assert "temporarily locked" in exc_info.value.detail
