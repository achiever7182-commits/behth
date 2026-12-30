import re
from typing import Any

from fastapi import APIRouter, Depends, Header, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db, get_engine
from app.core.errors import ApiError
from app.models.video import VideoChannel, VideoModeration, VideoReport
from app.modules.videos.moderation import (
    CATEGORY_DESCRIPTIONS,
    build_islamic_search_query,
    build_safety_note,
    evaluate_video_eligibility,
)
from app.modules.videos.youtube_client import youtube_client
from app.schemas.video import (
    VIDEO_CATEGORIES,
    AdminStatusSchema,
    ChannelUpsertRequest,
    ModerationPolicy,
    VerificationLevel,
    VideoCategorySchema,
    VideoChannelSchema,
    VideoItemSchema,
    VideoModerationRequest,
    VideoModerationSchema,
    VideoReportCreateRequest,
    VideoReportSchema,
    VideoReportUpdateRequest,
    VideoSearchResponseSchema,
)

router = APIRouter(prefix="/api/v1/videos", tags=["Videos"])

_TABLES_INITIALIZED = False


def _ensure_video_tables() -> None:
    global _TABLES_INITIALIZED
    if _TABLES_INITIALIZED:
        return
    engine = get_engine()
    VideoChannel.__table__.create(bind=engine, checkfirst=True)
    VideoModeration.__table__.create(bind=engine, checkfirst=True)
    VideoReport.__table__.create(bind=engine, checkfirst=True)
    _TABLES_INITIALIZED = True


def get_video_db() -> Session:
    _ensure_video_tables()
    yield from get_db()


def _is_admin_request(
    x_user_id: str | None,
    x_user_email: str | None,
    x_admin_token: str | None,
) -> bool:
    settings = get_settings()
    if settings.admin_api_token and x_admin_token and x_admin_token.strip() == settings.admin_api_token:
        return True
    if x_user_email and x_user_email.strip().lower() in settings.admin_email_set:
        return True
    if x_user_id and x_user_id.strip() in settings.admin_user_id_set:
        return True
    # In local development when no explicit admin list is configured, allow local admin testing with header
    if (
        settings.app_env == "development"
        and not settings.admin_email_set
        and not settings.admin_user_id_set
        and not settings.admin_api_token
        and x_admin_token == "dev-admin"
    ):
        return True
    return False


def _require_admin(
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    x_user_email: str | None = Header(default=None, alias="X-User-Email"),
    x_admin_token: str | None = Header(default=None, alias="X-Admin-Token"),
) -> str:
    if not _is_admin_request(x_user_id, x_user_email, x_admin_token):
        raise ApiError(
            status_code=403,
            code="ADMIN_REQUIRED",
            message="Administrator privileges are required to moderate channels or videos.",
        )
    return (x_user_email or x_user_id or "admin").strip()[:128]


def _parse_iso_duration(iso: str | None) -> str | None:
    if not iso:
        return None
    m = re.match(r"^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", iso)
    if not m:
        return None
    hours = int(m.group(1) or 0)
    minutes = int(m.group(2) or 0)
    seconds = int(m.group(3) or 0)
    if hours > 0:
        return f"{hours}:{minutes:02d}:{seconds:02d}"
    return f"{minutes}:{seconds:02d}"


def _pick_thumbnail(thumbnails: dict[str, Any]) -> str:
    for key in ("high", "medium", "default", "standard"):
        url = (thumbnails.get(key) or {}).get("url")
        if url:
            return str(url)
    return ""


def _load_moderation_maps(
    db: Session,
) -> tuple[dict[str, VideoChannel], dict[str, VideoModeration]]:
    channels = db.scalars(select(VideoChannel)).all()
    videos = db.scalars(select(VideoModeration)).all()
    return (
        {c.channel_id: c for c in channels},
        {v.video_id: v for v in videos},
    )


def _hydrate_video_items(
    raw_items: list[dict[str, Any]],
    details_map: dict[str, dict[str, Any]],
    channel_map: dict[str, VideoChannel],
    video_map: dict[str, VideoModeration],
    policy: ModerationPolicy,
    category: str | None,
) -> list[VideoItemSchema]:
    results: list[VideoItemSchema] = []
    for raw in raw_items:
        raw_id = raw.get("id")
        video_id = raw_id.get("videoId") if isinstance(raw_id, dict) else raw_id
        if not video_id or not isinstance(video_id, str):
            continue

        detail = details_map.get(video_id, {})
        # Skip unavailable/non-embeddable videos if status was returned
        yt_status = detail.get("status", {})
        if yt_status and yt_status.get("embeddable") is False:
            continue
        if yt_status and yt_status.get("privacyStatus") in {"private", "rejected"}:
            continue

        snippet = detail.get("snippet") or raw.get("snippet") or {}
        channel_id = str(snippet.get("channelId") or "")
        channel_title = str(snippet.get("channelTitle") or "Unknown Channel")
        title = str(snippet.get("title") or "Untitled Video")
        description = str(snippet.get("description") or "")
        published_at = str(snippet.get("publishedAt") or "")

        # 1. Check explicit blocklist first
        ch_mod = channel_map.get(channel_id)
        vid_mod = video_map.get(video_id)
        if (ch_mod and ch_mod.status == "blocked") or (vid_mod and vid_mod.status == "blocked"):
            continue

        # 2. Evaluate metadata eligibility
        eligible, _reason = evaluate_video_eligibility(title, description, channel_title)
        if not eligible:
            continue

        # 3. Determine verification level (never fabricated)
        verification: VerificationLevel = "unverified"
        if vid_mod and vid_mod.status == "approved":
            verification = "approved_video"
        elif ch_mod and ch_mod.status == "approved":
            verification = "approved_channel"

        if policy == "approved_only" and verification == "unverified":
            continue

        stats = detail.get("statistics", {})
        content_details = detail.get("contentDetails", {})
        view_raw = stats.get("viewCount")
        like_raw = stats.get("likeCount")

        results.append(
            VideoItemSchema(
                video_id=video_id,
                title=title,
                description=description,
                channel_id=channel_id,
                channel_title=channel_title,
                published_at=published_at,
                thumbnail_url=_pick_thumbnail(snippet.get("thumbnails") or {}),
                duration=_parse_iso_duration(content_details.get("duration")),
                view_count=int(view_raw) if str(view_raw or "").isdigit() else None,
                like_count=int(like_raw) if str(like_raw or "").isdigit() else None,
                category=(vid_mod.category if vid_mod and vid_mod.category else None)
                or (ch_mod.default_category if ch_mod and ch_mod.default_category else None)
                or category,
                verification_status=verification,
                eligibility_passed=True,
                safety_note=build_safety_note(verification),
                embed_url=f"https://www.youtube.com/embed/{video_id}?rel=0",
                youtube_url=f"https://www.youtube.com/watch?v={video_id}",
            )
        )
    return results


@router.get("/categories", response_model=list[VideoCategorySchema])
async def list_categories() -> list[VideoCategorySchema]:
    """List supported Islamic educational video categories."""
    return [
        VideoCategorySchema(name=cat, description=CATEGORY_DESCRIPTIONS.get(cat, ""))
        for cat in VIDEO_CATEGORIES
    ]


@router.get("/admin/status", response_model=AdminStatusSchema)
async def admin_status(
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    x_user_email: str | None = Header(default=None, alias="X-User-Email"),
    x_admin_token: str | None = Header(default=None, alias="X-Admin-Token"),
) -> AdminStatusSchema:
    settings = get_settings()
    return AdminStatusSchema(
        is_admin=_is_admin_request(x_user_id, x_user_email, x_admin_token),
        youtube_configured=settings.is_youtube_configured,
        default_moderation_policy=settings.video_moderation_policy,
    )


@router.get("/search", response_model=VideoSearchResponseSchema)
async def search_videos(
    q: str = Query(default="", max_length=200),
    category: str | None = Query(default=None),
    page_token: str | None = Query(default=None),
    max_results: int = Query(default=12, ge=1, le=24),
    policy: ModerationPolicy | None = Query(default=None),
    db: Session = Depends(get_video_db),
) -> VideoSearchResponseSchema:
    """Search YouTube Data API v3 with Islamic-content eligibility filtering and caching."""
    settings = get_settings()
    effective_policy: ModerationPolicy = policy or settings.video_moderation_policy
    valid_category = category if category in VIDEO_CATEGORIES else None
    effective_query = build_islamic_search_query(q, valid_category)

    search_data, cached = await youtube_client.search_videos(
        query=effective_query,
        max_results=max_results,
        page_token=page_token,
    )
    raw_items = search_data.get("items", [])
    video_ids = [
        item["id"]["videoId"]
        for item in raw_items
        if isinstance(item.get("id"), dict) and item["id"].get("videoId")
    ]
    details_map = await youtube_client.get_videos_details(video_ids)
    channel_map, video_map = _load_moderation_maps(db)

    items = _hydrate_video_items(
        raw_items=raw_items,
        details_map=details_map,
        channel_map=channel_map,
        video_map=video_map,
        policy=effective_policy,
        category=valid_category,
    )

    return VideoSearchResponseSchema(
        query=q,
        effective_query=effective_query,
        category=valid_category,
        moderation_policy=effective_policy,
        next_page_token=search_data.get("nextPageToken"),
        prev_page_token=search_data.get("prevPageToken"),
        total_results=int((search_data.get("pageInfo") or {}).get("totalResults") or len(items)),
        cached=cached,
        items=items,
    )


@router.get("/curated", response_model=VideoSearchResponseSchema)
async def get_curated_videos(
    category: str | None = Query(default=None),
    db: Session = Depends(get_video_db),
) -> VideoSearchResponseSchema:
    """Fetch curated Islamic educational recommendations (prioritizing approved channels)."""
    valid_category = category if category in VIDEO_CATEGORIES else None
    channel_map, video_map = _load_moderation_maps(db)
    approved_channels = [c for c in channel_map.values() if c.status == "approved"]

    effective_query = build_islamic_search_query("", valid_category)
    target_channel = approved_channels[0].channel_id if approved_channels and not valid_category else None

    search_data, cached = await youtube_client.search_videos(
        query=effective_query,
        max_results=8,
        channel_id=target_channel,
    )
    raw_items = search_data.get("items", [])
    video_ids = [
        item["id"]["videoId"]
        for item in raw_items
        if isinstance(item.get("id"), dict) and item["id"].get("videoId")
    ]
    details_map = await youtube_client.get_videos_details(video_ids)
    items = _hydrate_video_items(
        raw_items=raw_items,
        details_map=details_map,
        channel_map=channel_map,
        video_map=video_map,
        policy="label_unverified",
        category=valid_category,
    )
    # Sort approved channels/videos first in curated recommendations
    items.sort(key=lambda v: 0 if v.verification_status != "unverified" else 1)

    return VideoSearchResponseSchema(
        query="",
        effective_query=effective_query,
        category=valid_category,
        moderation_policy="label_unverified",
        next_page_token=search_data.get("nextPageToken"),
        prev_page_token=search_data.get("prevPageToken"),
        total_results=len(items),
        cached=cached,
        items=items,
    )


@router.get("/watch/{video_id}", response_model=VideoItemSchema)
async def get_video_detail(
    video_id: str,
    db: Session = Depends(get_video_db),
) -> VideoItemSchema:
    """Fetch metadata for a single video while enforcing blocklist and eligibility checks."""
    details_map = await youtube_client.get_videos_details([video_id])
    detail = details_map.get(video_id)
    if not detail:
        raise ApiError(
            status_code=404,
            code="VIDEO_NOT_FOUND",
            message="This video is unavailable, private, or could not be found on YouTube.",
        )

    channel_map, video_map = _load_moderation_maps(db)
    snippet = detail.get("snippet") or {}
    channel_id = str(snippet.get("channelId") or "")
    ch_mod = channel_map.get(channel_id)
    vid_mod = video_map.get(video_id)
    if (ch_mod and ch_mod.status == "blocked") or (vid_mod and vid_mod.status == "blocked"):
        raise ApiError(
            status_code=403,
            code="VIDEO_BLOCKED",
            message="This video or channel has been blocked by platform moderators.",
        )

    hydrated = _hydrate_video_items(
        raw_items=[detail],
        details_map=details_map,
        channel_map=channel_map,
        video_map=video_map,
        policy="label_unverified",
        category=None,
    )
    if not hydrated:
        raise ApiError(
            status_code=403,
            code="VIDEO_INELIGIBLE",
            message="This video is not embeddable or did not pass content eligibility checks.",
        )
    return hydrated[0]


@router.post("/reports", response_model=VideoReportSchema, status_code=status.HTTP_201_CREATED)
async def submit_report(
    payload: VideoReportCreateRequest,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_video_db),
) -> VideoReportSchema:
    """Allow users to report inappropriate, misleading, or non-educational videos."""
    report = VideoReport(
        video_id=payload.video_id.strip(),
        channel_id=payload.channel_id,
        video_title=payload.video_title,
        reason=payload.reason.strip(),
        details=payload.details,
        reporter_id=(x_user_id or "anonymous").strip()[:128],
        status="open",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return VideoReportSchema(
        id=report.id,
        video_id=report.video_id,
        channel_id=report.channel_id,
        video_title=report.video_title,
        reason=report.reason,
        details=report.details,
        reporter_id=report.reporter_id,
        status=report.status,  # type: ignore[arg-type]
        reviewed_by=report.reviewed_by,
        created_at=report.created_at,
    )


@router.get("/channels", response_model=list[VideoChannelSchema])
async def list_channels(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_video_db),
) -> list[VideoChannelSchema]:
    stmt = select(VideoChannel).order_by(desc(VideoChannel.updated_at))
    if status_filter in {"approved", "pending", "blocked"}:
        stmt = stmt.where(VideoChannel.status == status_filter)
    rows = db.scalars(stmt).all()
    return [
        VideoChannelSchema(
            id=r.id,
            channel_id=r.channel_id,
            channel_title=r.channel_title,
            status=r.status,  # type: ignore[arg-type]
            default_category=r.default_category,
            notes=r.notes,
            moderated_by=r.moderated_by,
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        for r in rows
    ]


@router.post("/admin/channels", response_model=VideoChannelSchema)
async def upsert_channel_moderation(
    payload: ChannelUpsertRequest,
    admin_actor: str = Depends(_require_admin),
    db: Session = Depends(get_video_db),
) -> VideoChannelSchema:
    existing = db.scalar(
        select(VideoChannel).where(VideoChannel.channel_id == payload.channel_id.strip())
    )
    if existing:
        existing.channel_title = payload.channel_title.strip()
        existing.status = payload.status
        existing.default_category = payload.default_category
        existing.notes = payload.notes
        existing.moderated_by = admin_actor
        row = existing
    else:
        row = VideoChannel(
            channel_id=payload.channel_id.strip(),
            channel_title=payload.channel_title.strip(),
            status=payload.status,
            default_category=payload.default_category,
            notes=payload.notes,
            moderated_by=admin_actor,
        )
        db.add(row)
    db.commit()
    db.refresh(row)
    return VideoChannelSchema(
        id=row.id,
        channel_id=row.channel_id,
        channel_title=row.channel_title,
        status=row.status,  # type: ignore[arg-type]
        default_category=row.default_category,
        notes=row.notes,
        moderated_by=row.moderated_by,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.post("/admin/videos", response_model=VideoModerationSchema)
async def upsert_video_moderation(
    payload: VideoModerationRequest,
    admin_actor: str = Depends(_require_admin),
    db: Session = Depends(get_video_db),
) -> VideoModerationSchema:
    existing = db.scalar(
        select(VideoModeration).where(VideoModeration.video_id == payload.video_id.strip())
    )
    if existing:
        existing.channel_id = payload.channel_id
        existing.title = payload.title
        existing.status = payload.status
        existing.category = payload.category
        existing.notes = payload.notes
        existing.moderated_by = admin_actor
        row = existing
    else:
        row = VideoModeration(
            video_id=payload.video_id.strip(),
            channel_id=payload.channel_id,
            title=payload.title,
            status=payload.status,
            category=payload.category,
            notes=payload.notes,
            moderated_by=admin_actor,
        )
        db.add(row)
    db.commit()
    db.refresh(row)
    return VideoModerationSchema(
        id=row.id,
        video_id=row.video_id,
        channel_id=row.channel_id,
        title=row.title,
        status=row.status,  # type: ignore[arg-type]
        category=row.category,
        notes=row.notes,
        moderated_by=row.moderated_by,
        updated_at=row.updated_at,
    )


@router.get("/admin/reports", response_model=list[VideoReportSchema])
async def list_reports(
    _admin_actor: str = Depends(_require_admin),
    db: Session = Depends(get_video_db),
) -> list[VideoReportSchema]:
    rows = db.scalars(select(VideoReport).order_by(desc(VideoReport.created_at))).all()
    return [
        VideoReportSchema(
            id=r.id,
            video_id=r.video_id,
            channel_id=r.channel_id,
            video_title=r.video_title,
            reason=r.reason,
            details=r.details,
            reporter_id=r.reporter_id,
            status=r.status,  # type: ignore[arg-type]
            reviewed_by=r.reviewed_by,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.patch("/admin/reports/{report_id}", response_model=VideoReportSchema)
async def update_report_status(
    report_id: str,
    payload: VideoReportUpdateRequest,
    admin_actor: str = Depends(_require_admin),
    db: Session = Depends(get_video_db),
) -> VideoReportSchema:
    row = db.scalar(select(VideoReport).where(VideoReport.id == report_id))
    if not row:
        raise ApiError(status_code=404, code="REPORT_NOT_FOUND", message="Video report not found.")
    row.status = payload.status
    row.reviewed_by = admin_actor
    db.commit()
    db.refresh(row)
    return VideoReportSchema(
        id=row.id,
        video_id=row.video_id,
        channel_id=row.channel_id,
        video_title=row.video_title,
        reason=row.reason,
        details=row.details,
        reporter_id=row.reporter_id,
        status=row.status,  # type: ignore[arg-type]
        reviewed_by=row.reviewed_by,
        created_at=row.created_at,
    )
