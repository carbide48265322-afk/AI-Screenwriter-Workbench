import os
from celery import Celery
from celery.signals import setup_logging

from app.config import settings
import structlog

# Configure structured logging for Celery
@setup_logging.connect
def setup_celery_logging(**kwargs):
    """Setup structured logging for Celery."""
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.dev.ConsoleRenderer()
        ],
        wrapper_class=structlog.BoundLogger,
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=False,
    )

# Create Celery app
celery_app = Celery(
    "screenwriter_tasks",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

# Configure Celery
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,  # 5 minutes
    task_soft_time_limit=240,  # 4 minutes
    worker_prefetch_multiplier=1,  # Fair dispatch
    task_acks_late=True,  # Acknowledge after task completes
    broker_connection_retry_on_startup=True,
)

# Task routes
celery_app.conf.task_routes = {
    "app.tasks.generate_tasks.*": {"queue": "ai_generation"},
    "app.tasks.export_tasks.*": {"queue": "export"},
}

# Default queue
celery_app.conf.task_default_queue = "default"

# Import tasks to register them
from app.tasks import generate_tasks, export_tasks

logger = structlog.get_logger()
logger.info("celery_app_configured", broker_url=settings.REDIS_URL)