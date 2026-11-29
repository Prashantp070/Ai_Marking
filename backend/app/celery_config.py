# Celery configuration with explicit default queue

from celery import Celery
from .config import get_settings

settings = get_settings()

celery = Celery(
    "ai_evaluation_tasks",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_default_queue="celery",  # explicit default queue
    task_routes={"app.services.batch_processing_service.*": {"queue": "celery"}},
)

# Auto-discover tasks in the services package
celery.autodiscover_tasks(["app.services", "app.services.batch_processing_service"])
