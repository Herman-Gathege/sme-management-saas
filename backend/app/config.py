from datetime import timedelta
import os


def _csv(value, default=None):
    if not value:
        return default
    return [item.strip() for item in value.split(",") if item.strip()]


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY")
    if not SECRET_KEY:
        raise RuntimeError("SECRET_KEY is not set")

    DATABASE_URL = os.environ.get("DATABASE_URL")
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set")

    # Neon sometimes gives postgres://, SQLAlchemy prefers postgresql://
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://")

    SQLALCHEMY_DATABASE_URI = DATABASE_URL
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
        "pool_size": 5,
        "max_overflow": 10,
    }

    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    if not JWT_SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY is not set")

    JWT_ALGORITHM = "HS256"

    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)

    # A Fernet key is mandatory in production: a random per-boot key would
    # silently make previously encrypted data undecryptable.
    KRA_ENCRYPTION_KEY = os.environ.get("KRA_ENCRYPTION_KEY")
    if not KRA_ENCRYPTION_KEY:
        raise RuntimeError("KRA_ENCRYPTION_KEY is not set")

    ETIMS_SANDBOX_URL = os.environ.get("ETIMS_SANDBOX_URL")
    ETIMS_LIVE_URL = os.environ.get("ETIMS_LIVE_URL")
    ETIMS_MODE = os.environ.get("ETIMS_MODE", "mock")

    CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", "redis://redis:6379/0")
    CELERY_RESULT_BACKEND = os.environ.get(
        "CELERY_RESULT_BACKEND", "redis://redis:6379/0"
    )

    # Comma-separated list of allowed browser origins.
    CORS_ORIGINS = _csv(os.environ.get("CORS_ORIGINS"), default=[])