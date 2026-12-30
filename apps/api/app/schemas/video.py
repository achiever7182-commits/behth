from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.hadith import CamelModel

VIDEO_CATEGORIES: tuple[str, ...] = (
    "Quran",
    "Recitation",
    "Tafseer",
    "Hadith",
    "Seerah",
    "Islamic History",
    "Lectures",
    "Arabic Learning",
    "Kids Islamic Learning",
)

VerificationLevel = Literal["approved_channel", "approved_video", "unverified"]
ModerationPolicy = Literal["label_unverified", "approved_only"]


class VideoItemSchema(CamelModel):
    video_id: str
    title: str
    description: str
    channel_id: str
    channel_title: str
    published_at: str
    thumbnail_url: str
    duration: str | None = None
    view_count: int | None = None
    like_count: int | None = None
    category: str | None = None
    verification_status: VerificationLevel = "unverified"
    eligibility_passed: bool = True
    safety_note: str
    embed_url: str
    youtube_url: str


class VideoSearchResponseSchema(CamelModel):
    query: str
    effective_query: str
    category: str | None = None
    moderation_policy: ModerationPolicy
    next_page_token: str | None = None
    prev_page_token: str | None = None
    total_results: int = 0
    cached: bool = False
    items: list[VideoItemSchema] = []


class VideoCategorySchema(CamelModel):
    name: str
    description: str


class VideoChannelSchema(CamelModel):
    id: str
    channel_id: str
    channel_title: str
    status: Literal["approved", "pending", "blocked"]
    default_category: str | None = None
    notes: str | None = None
    moderated_by: str | None = None
    created_at: datetime
    updated_at: datetime


class ChannelUpsertRequest(CamelModel):
    channel_id: str = Field(..., min_length=3, max_length=64)
    channel_title: str = Field(..., min_length=1, max_length=200)
    status: Literal["approved", "pending", "blocked"]
    default_category: str | None = Field(default=None, max_length=64)
    notes: str | None = Field(default=None, max_length=1000)


class VideoModerationSchema(CamelModel):
    id: str
    video_id: str
    channel_id: str | None = None
    title: str | None = None
    status: Literal["approved", "blocked"]
    category: str | None = None
    notes: str | None = None
    moderated_by: str | None = None
    updated_at: datetime


class VideoModerationRequest(CamelModel):
    video_id: str = Field(..., min_length=3, max_length=32)
    channel_id: str | None = Field(default=None, max_length=64)
    title: str | None = Field(default=None, max_length=300)
    status: Literal["approved", "blocked"]
    category: str | None = Field(default=None, max_length=64)
    notes: str | None = Field(default=None, max_length=1000)


class VideoReportCreateRequest(CamelModel):
    video_id: str = Field(..., min_length=3, max_length=32)
    channel_id: str | None = Field(default=None, max_length=64)
    video_title: str | None = Field(default=None, max_length=300)
    reason: str = Field(..., min_length=2, max_length=100)
    details: str | None = Field(default=None, max_length=2000)


class VideoReportSchema(CamelModel):
    id: str
    video_id: str
    channel_id: str | None = None
    video_title: str | None = None
    reason: str
    details: str | None = None
    reporter_id: str
    status: Literal["open", "reviewed", "dismissed", "actioned"]
    reviewed_by: str | None = None
    created_at: datetime


class VideoReportUpdateRequest(CamelModel):
    status: Literal["open", "reviewed", "dismissed", "actioned"]


class AdminStatusSchema(CamelModel):
    is_admin: bool
    youtube_configured: bool
    default_moderation_policy: ModerationPolicy
