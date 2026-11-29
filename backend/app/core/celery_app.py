"""Celery app wrapper.

Provides the Celery instance with explicit queue configuration.
The actual Celery app is defined in `app.celery_config`.
"""

from ..celery_config import celery
