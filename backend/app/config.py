"""
Application configuration.

PRODUCTION DEPLOYMENT CHECKLIST (MUST CHANGE THESE ENVS BEFORE DEPLOYING):
1. SECRET_KEY: Change to a secure, random string (e.g., openssl rand -hex 32). Default/dev values will prevent startup in production.
2. ENVIRONMENT: Set to 'production'.
3. ALLOWED_ORIGINS: Set to a comma-separated list of production domains (e.g. 'https://your-domain.com').
4. GEMINI_API_KEY / GROQ_API_KEY: Set at least one cloud-based API key (from Google AI Studio or Groq Console).
5. MONGODB_URL: Set to MongoDB Atlas connection string.
6. REDIS_URL: Set to production Redis broker instance.
7. SMTP_USER / SMTP_PASSWORD: Set credentials for system OTP emails.
8. AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_STORAGE_BUCKET_NAME: Set if uploading sheets to AWS S3.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # App
    APP_NAME: str = "AI Answer Sheet Evaluation"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # Database - MongoDB
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "ai_evaluation"

    # JWT Security
    # Default key is insecure; strict checks will block startup in production if default is used.
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Security CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # Rate Limiting
    RATE_LIMIT_LOGIN: int = 5
    RATE_LIMIT_DEFAULT: int = 60
    RATE_LIMIT_BATCH: int = 10

    # File Storage
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 52428800  # 50MB
    ALLOWED_EXTENSIONS: list[str] = [".pdf", ".jpg", ".jpeg", ".png", ".zip"]

    # AI Settings
    OPENROUTER_API_KEY: str = ""
    CEREBRAS_API_KEY: str = ""
    NVIDIA_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    AI_PROVIDER: str = "gemini"  # gemini or openai
    EVALUATION_MODE: str = "medium"  # lenient, medium, strict
    DAILY_GEMINI_LIMIT: int = 100
    DAILY_GROQ_LIMIT: int = 50

    # Celery & Storage Settings
    REDIS_URL: str = "redis://localhost:6379/0"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_STORAGE_BUCKET_NAME: str = ""

    # Email (for OTP)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "noreply@aievaluation.com"

    # OTP
    OTP_EXPIRE_MINUTES: int = 10
    OTP_LENGTH: int = 6

    # Optional integrations
    SENTRY_DSN: str = ""

    class Config:
        env_file = "../.env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()
