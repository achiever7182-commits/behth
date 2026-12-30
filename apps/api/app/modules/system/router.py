from datetime import UTC, datetime

from fastapi import APIRouter

from app.core.config import get_settings
from app.modules import PLANNED_MODULES
from app.schemas.system import ConfigResponse, FeatureFlags, HealthResponse, StatusResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check() -> HealthResponse:
    """Liveness probe confirming the API process is responsive."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        timestamp=datetime.now(UTC),
    )


@router.get("/api/v1/status", response_model=StatusResponse, tags=["System"])
async def system_status() -> StatusResponse:
    """Readiness and subsystem configuration status (no secrets exposed)."""
    settings = get_settings()
    modules: dict[str, str] = {
        "core": "foundation",
        "database_schema": "foundation",
        "auth_integration": "foundation",
        **PLANNED_MODULES,
        "quran": "active",
        "hadith": "active",
    }
    return StatusResponse(
        status="operational",
        environment=settings.app_env,
        version=settings.app_version,
        database_configured=settings.is_database_configured,
        supabase_configured=settings.is_supabase_configured,
        pgvector_ready=True,
        modules=modules,  # type: ignore[arg-type]
        timestamp=datetime.now(UTC),
    )


@router.get("/api/v1/config", response_model=ConfigResponse, tags=["System"])
async def public_config() -> ConfigResponse:
    """Non-sensitive public configuration consumed by the web application."""
    settings = get_settings()
    return ConfigResponse(
        app_name=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        supported_languages=settings.supported_languages,
        default_language=settings.default_language,
        features=FeatureFlags(
            auth=settings.is_supabase_configured,
            google_oauth=(
                settings.is_supabase_configured and settings.next_public_enable_google_auth
            ),
            quran=True,
            hadith=True,
            tafseer=False,
            ai_research=False,
            hadith_checker=False,
        ),
        rate_limit_per_minute=settings.rate_limit_requests_per_minute,
    )
