from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    timestamp: datetime


class StatusResponse(BaseModel):
    status: Literal["operational", "degraded"]
    environment: str
    version: str
    database_configured: bool
    supabase_configured: bool
    pgvector_ready: bool
    modules: dict[str, Literal["planned", "foundation", "active"]]
    timestamp: datetime


class FeatureFlags(BaseModel):
    auth: bool
    google_oauth: bool
    quran: bool
    hadith: bool
    tafseer: bool
    ai_research: bool
    hadith_checker: bool


class ConfigResponse(BaseModel):
    app_name: str
    version: str
    environment: str
    supported_languages: list[str]
    default_language: str
    features: FeatureFlags
    rate_limit_per_minute: int = Field(ge=1)
