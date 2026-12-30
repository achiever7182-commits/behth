import hashlib
import json
import logging
import time
from pathlib import Path
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.errors import ApiError

logger = logging.getLogger("islamic_ai.videos.youtube")

YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"
VIDEO_CACHE_DIR = Path(__file__).resolve().parents[3] / "data" / "video_cache"
SEARCH_CACHE_TTL = 6 * 60 * 60  # 6 hours to conserve 100-unit search quota
DETAIL_CACHE_TTL = 24 * 60 * 60  # 24 hours for 1-unit video detail lookups


class VideoDiskCache:
    """Memory + disk JSON cache for YouTube API v3 responses to respect quota limits."""

    def __init__(self, cache_dir: Path = VIDEO_CACHE_DIR) -> None:
        self._dir = cache_dir
        self._dir.mkdir(parents=True, exist_ok=True)
        self._mem: dict[str, tuple[float, Any]] = {}

    def _path(self, key: str) -> Path:
        digest = hashlib.sha256(key.encode("utf-8")).hexdigest()[:32]
        return self._dir / f"{digest}.json"

    def get(self, key: str, ttl_seconds: int) -> Any | None:
        now = time.time()
        mem = self._mem.get(key)
        if mem is not None:
            ts, data = mem
            if now - ts < ttl_seconds:
                return data

        path = self._path(key)
        if path.exists():
            try:
                mtime = path.stat().st_mtime
                if now - mtime < ttl_seconds:
                    data = json.loads(path.read_text(encoding="utf-8"))
                    self._mem[key] = (mtime, data)
                    return data
            except (OSError, json.JSONDecodeError):
                return None
        return None

    def set(self, key: str, data: Any) -> None:
        now = time.time()
        self._mem[key] = (now, data)
        try:
            self._path(key).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        except OSError as exc:
            logger.warning("Failed writing video cache: %s", exc)


class YouTubeDataClient:
    """Server-side-only YouTube Data API v3 client (never exposes API key to frontend)."""

    def __init__(self) -> None:
        self._cache = VideoDiskCache()

    def _require_api_key(self) -> str:
        settings = get_settings()
        key = settings.youtube_api_key.strip()
        if not key:
            raise ApiError(
                status_code=503,
                code="YOUTUBE_API_NOT_CONFIGURED",
                message=(
                    "YouTube Data API v3 is not configured on the backend. "
                    "Set YOUTUBE_API_KEY in the server environment."
                ),
            )
        return key

    async def _request(self, endpoint: str, params: dict[str, Any]) -> dict[str, Any]:
        api_key = self._require_api_key()
        full_params = {**params, "key": api_key}
        url = f"{YOUTUBE_API_BASE}/{endpoint}"

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(url, params=full_params)
        except httpx.HTTPError as exc:
            logger.warning("YouTube API network error on %s: %s", endpoint, exc)
            raise ApiError(
                status_code=502,
                code="YOUTUBE_UPSTREAM_UNAVAILABLE",
                message="Unable to reach YouTube Data API at the moment. Please try again.",
            ) from exc

        if resp.status_code == 200:
            return resp.json()

        # Parse YouTube error safely without ever echoing the API key
        reason = ""
        err_message = f"YouTube API returned status {resp.status_code}."
        try:
            payload = resp.json()
            err = payload.get("error", {})
            err_message = err.get("message") or err_message
            errors = err.get("errors") or []
            if errors and isinstance(errors[0], dict):
                reason = str(errors[0].get("reason") or "")
        except ValueError:
            pass

        if resp.status_code == 403 and reason in {"quotaExceeded", "dailyLimitExceeded"}:
            raise ApiError(
                status_code=429,
                code="YOUTUBE_QUOTA_EXCEEDED",
                message="YouTube API daily quota limit reached. Showing cached results where available.",
            )
        if resp.status_code in {400, 401, 403}:
            raise ApiError(
                status_code=502,
                code="YOUTUBE_API_ERROR",
                message=f"YouTube API request error: {err_message}",
            )
        raise ApiError(
            status_code=502,
            code="YOUTUBE_API_ERROR",
            message=err_message,
        )

    async def search_videos(
        self,
        query: str,
        max_results: int = 12,
        page_token: str | None = None,
        channel_id: str | None = None,
    ) -> tuple[dict[str, Any], bool]:
        cache_key = f"search:{query}:{max_results}:{page_token or ''}:{channel_id or ''}"
        cached = self._cache.get(cache_key, SEARCH_CACHE_TTL)
        if cached is not None:
            return cached, True

        params: dict[str, Any] = {
            "part": "snippet",
            "type": "video",
            "videoEmbeddable": "true",
            "safeSearch": "strict",
            "maxResults": max_results,
            "q": query,
        }
        if page_token:
            params["pageToken"] = page_token
        if channel_id:
            params["channelId"] = channel_id

        data = await self._request("search", params)
        self._cache.set(cache_key, data)
        return data, False

    async def get_videos_details(self, video_ids: list[str]) -> dict[str, dict[str, Any]]:
        cleaned = [vid.strip() for vid in video_ids if vid.strip()]
        if not cleaned:
            return {}

        result: dict[str, dict[str, Any]] = {}
        missing: list[str] = []
        for vid in cleaned:
            cached = self._cache.get(f"video:{vid}", DETAIL_CACHE_TTL)
            if cached is not None:
                result[vid] = cached
            else:
                missing.append(vid)

        if missing:
            data = await self._request(
                "videos",
                {
                    "part": "snippet,contentDetails,statistics,status",
                    "id": ",".join(missing[:50]),
                },
            )
            for item in data.get("items", []):
                vid = item.get("id")
                if vid:
                    self._cache.set(f"video:{vid}", item)
                    result[vid] = item

        return result


youtube_client = YouTubeDataClient()
