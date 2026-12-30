import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.core.rate_limit import RateLimitMiddleware
from app.modules.hadith.router import router as hadith_router
from app.modules.quran.router import router as quran_router
from app.modules.system.router import router as system_router
from app.modules.videos.router import router as videos_router

logger = logging.getLogger("islamic_ai.api")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    settings = get_settings()
    configure_logging(settings.log_level)
    logger.info(
        "Starting %s v%s (env=%s, db_configured=%s, supabase_configured=%s)",
        settings.app_name,
        settings.app_version,
        settings.app_env,
        settings.is_database_configured,
        settings.is_supabase_configured,
    )
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.app_version,
        description=(
            "Modular backend foundation for the Islamic AI multilingual research platform. "
            "Phase 01 exposes system health, status, and public configuration endpoints."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "Accept",
            "Accept-Language",
            "X-User-Id",
            "X-User-Email",
            "X-Admin-Token",
        ],
    )
    app.add_middleware(
        RateLimitMiddleware,
        requests_per_minute=settings.rate_limit_requests_per_minute,
    )

    register_exception_handlers(app)
    app.include_router(system_router)
    app.include_router(quran_router)
    app.include_router(hadith_router)
    app.include_router(videos_router)
    return app


app = create_app()
