from datetime import datetime
from beanie import Document
from pydantic import Field

class SystemConfig(Document):
    default_grading_strictness: str = "medium"
    plagiarism_similarity_threshold: float = 0.35
    voice_evaluation_enabled: bool = True
    plagiarism_detection_enabled: bool = True
    digest_frequency: str = "weekly"
    digest_recipients: list[str] = []
    max_failed_attempts: int = 5
    peer_evaluation_enabled: bool = True
    gamified_quizzes_enabled: bool = True
    parent_portal_enabled: bool = True
    audio_notes_enabled: bool = True
    blueprint_generator_enabled: bool = True
    remedial_planner_enabled: bool = True
    plagiarism_min_words: int = 10
    plagiarism_exclude_quotes: bool = True
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "system_config"
