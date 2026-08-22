from beanie import Document

class AIProviderUsage(Document):
    date: str  # YYYY-MM-DD format
    gemini_calls: int = 0
    groq_calls: int = 0
    local_calls: int = 0
    feature_gemini: dict[str, int] = {}
    feature_groq: dict[str, int] = {}
    feature_local: dict[str, int] = {}

    class Settings:
        name = "ai_provider_usage"
