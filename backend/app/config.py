import os
from typing import List, Optional
from pydantic_settings import BaseSettings
import structlog

logger = structlog.get_logger()


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Environment
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str
    DB_USER: str = "postgres"
    DB_PASSWORD: str = "postgres"

    # Redis
    REDIS_URL: str

    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    ALLOWED_HOSTS: List[str] = ["localhost", "127.0.0.1", "frontend"]

    # AI Configuration
    AI_PROVIDER: str = "mock"  # mock, openai, aliyun
    OPENAI_API_KEY: Optional[str] = None

    # Logging
    LOG_LEVEL: str = "INFO"

    # File uploads
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB
    UPLOAD_DIR: str = "/tmp/uploads"

    # WebSocket
    WEBSOCKET_PATH: str = "/api/v1/ws"

    class Config:
        env_file = ".env"
        case_sensitive = True


# Load settings
settings = Settings()


# Security validation for AI provider
if settings.AI_PROVIDER != "mock":
    if settings.AI_PROVIDER == "openai" and not settings.OPENAI_API_KEY:
        raise ValueError(f"AI_PROVIDER={settings.AI_PROVIDER} requires OPENAI_API_KEY")
    elif settings.AI_PROVIDER == "aliyun" and not settings.OPENAI_API_KEY:
        raise ValueError(f"AI_PROVIDER={settings.AI_PROVIDER} requires OPENAI_API_KEY (for Aliyun compatibility)")
else:
    logger.warning("Running in MOCK mode - real API keys will NOT be loaded")


# Environment-specific settings
if settings.ENVIRONMENT == "development":
    settings.DEBUG = True
    settings.LOG_LEVEL = "DEBUG"
    # Allow all hosts in development
    settings.ALLOWED_HOSTS = ["*"]