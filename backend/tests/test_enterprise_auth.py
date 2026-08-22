from datetime import timedelta

from app.core.security import create_token_pair, get_password_hash, verify_password


def test_create_token_pair_returns_access_and_refresh_tokens():
    tokens = create_token_pair({"sub": "user-1", "role": "teacher"}, expires_delta=timedelta(minutes=30))

    assert "access_token" in tokens
    assert "refresh_token" in tokens
    assert tokens["token_type"] == "bearer"


def test_password_hashing_and_verification_round_trip():
    password = "SecurePass123!"
    hashed = get_password_hash(password)

    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("wrong-password", hashed)
