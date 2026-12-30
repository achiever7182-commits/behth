import asyncio
import json
import logging
import math
import re
import time
from pathlib import Path
from typing import Any

import httpx

from app.core.errors import ApiError
from app.modules.hadith.providers.base import HadithProvider
from app.modules.quran.normalize import normalize_arabic_for_search
from app.schemas.hadith import (
    HadithCollectionSchema,
    HadithEditionSchema,
    HadithItemSchema,
    HadithProviderMetadataSchema,
    HadithReferenceSchema,
    HadithScholarlyGradeSchema,
    HadithSearchResponseSchema,
    HadithSectionResponseSchema,
    HadithSectionSchema,
    HadithSourceMetadataSchema,
)

logger = logging.getLogger("islamic_ai.hadith.fawazahmed")

PROVIDER_ID = "fawazahmed0/hadith-api"
CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1"
REPO_URL = "https://github.com/fawazahmed0/hadith-api"

DEFAULT_CACHE_DIR = Path(__file__).resolve().parents[4] / "data" / "hadith_cache"
CATALOG_TTL_SECONDS = 24 * 60 * 60  # 24 hours for editions/info
CORPUS_TTL_SECONDS = 7 * 24 * 60 * 60  # 7 days for immutable edition/section files

ARABIC_CHAR_RE = re.compile(r"[\u0600-\u06FF]")
BOOK_HADITH_RE = re.compile(r"^\s*(\d+)\s*[:/]\s*(\d+)\s*$")


class JsonDiskCache:
    """Two-tier (in-memory + disk) JSON cache to avoid re-downloading large corpus files."""

    def __init__(self, cache_dir: Path = DEFAULT_CACHE_DIR) -> None:
        self._cache_dir = cache_dir
        self._cache_dir.mkdir(parents=True, exist_ok=True)
        self._memory: dict[str, tuple[float, Any]] = {}
        self._locks: dict[str, asyncio.Lock] = {}

    def _safe_path(self, key: str) -> Path:
        sanitized = re.sub(r"[^a-zA-Z0-9._-]", "_", key)
        return self._cache_dir / f"{sanitized}.json"

    def get_lock(self, key: str) -> asyncio.Lock:
        if key not in self._locks:
            self._locks[key] = asyncio.Lock()
        return self._locks[key]

    def get(self, key: str, ttl_seconds: int) -> Any | None:
        now = time.time()
        mem_entry = self._memory.get(key)
        if mem_entry is not None:
            ts, data = mem_entry
            if now - ts < ttl_seconds:
                return data

        path = self._safe_path(key)
        if path.exists():
            try:
                mtime = path.stat().st_mtime
                if now - mtime < ttl_seconds:
                    data = json.loads(path.read_text(encoding="utf-8"))
                    self._memory[key] = (mtime, data)
                    return data
            except (OSError, json.JSONDecodeError) as exc:
                logger.warning("Failed reading cache key=%s: %s", key, exc)
        return None

    def set(self, key: str, data: Any) -> None:
        now = time.time()
        self._memory[key] = (now, data)
        path = self._safe_path(key)
        try:
            path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        except OSError as exc:
            logger.warning("Failed writing cache key=%s: %s", key, exc)


class FawazAhmedHadithProvider(HadithProvider):
    """Provider for https://github.com/fawazahmed0/hadith-api (Unlicense)."""

    def __init__(self, cache_dir: Path = DEFAULT_CACHE_DIR) -> None:
        self._cache = JsonDiskCache(cache_dir)

    @property
    def metadata(self) -> HadithProviderMetadataSchema:
        return HadithProviderMetadataSchema(
            id=PROVIDER_ID,
            name="Fawaz Ahmed Hadith API",
            repository_url=REPO_URL,
            cdn_base_url=CDN_BASE,
            license="The Unlicense (Public Domain)",
            attribution_note=(
                "Released under The Unlicense (public domain). Original edition metadata, "
                "reference numbering, and scholarly grades are preserved verbatim."
            ),
        )

    async def _fetch_json_with_fallback(
        self,
        cache_key: str,
        min_url: str,
        full_url: str,
        ttl_seconds: int,
    ) -> Any:
        cached = self._cache.get(cache_key, ttl_seconds)
        if cached is not None:
            return cached

        async with self._cache.get_lock(cache_key):
            cached = self._cache.get(cache_key, ttl_seconds)
            if cached is not None:
                return cached

            last_error: Exception | None = None
            async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
                for url in (min_url, full_url):
                    try:
                        resp = await client.get(url)
                        if resp.status_code == 200:
                            data = resp.json()
                            self._cache.set(cache_key, data)
                            return data
                        last_error = RuntimeError(f"HTTP {resp.status_code} from {url}")
                    except (httpx.HTTPError, ValueError) as exc:
                        last_error = exc
                        logger.warning("Fetch failed for %s: %s", url, exc)

            raise ApiError(
                status_code=502,
                code="HADITH_UPSTREAM_ERROR",
                message=f"Unable to load Hadith data from upstream CDN: {last_error}",
            )

    async def _get_raw_editions(self) -> dict[str, Any]:
        return await self._fetch_json_with_fallback(
            "editions",
            f"{CDN_BASE}/editions.min.json",
            f"{CDN_BASE}/editions.json",
            CATALOG_TTL_SECONDS,
        )

    async def _get_raw_info(self) -> dict[str, Any]:
        return await self._fetch_json_with_fallback(
            "info",
            f"{CDN_BASE}/info.min.json",
            f"{CDN_BASE}/info.json",
            CATALOG_TTL_SECONDS,
        )

    async def _get_edition_section(self, edition_name: str, section_number: int) -> dict[str, Any]:
        return await self._fetch_json_with_fallback(
            f"sec_{edition_name}_{section_number}",
            f"{CDN_BASE}/editions/{edition_name}/sections/{section_number}.min.json",
            f"{CDN_BASE}/editions/{edition_name}/sections/{section_number}.json",
            CORPUS_TTL_SECONDS,
        )

    async def _get_full_edition(self, edition_name: str) -> dict[str, Any]:
        return await self._fetch_json_with_fallback(
            f"full_{edition_name}",
            f"{CDN_BASE}/editions/{edition_name}.min.json",
            f"{CDN_BASE}/editions/{edition_name}.json",
            CORPUS_TTL_SECONDS,
        )

    async def list_collections(self) -> list[HadithCollectionSchema]:
        editions_raw, info_raw = await asyncio.gather(
            self._get_raw_editions(),
            self._get_raw_info(),
        )
        collections: list[HadithCollectionSchema] = []
        for col_id, col_data in editions_raw.items():
            raw_editions = col_data.get("collection", [])
            editions = [
                HadithEditionSchema(
                    name=ed["name"],
                    collection_id=col_id,
                    author=ed.get("author") or "Unknown",
                    language=ed.get("language") or "Unknown",
                    direction="rtl" if ed.get("direction") == "rtl" else "ltr",
                    has_sections=bool(ed.get("has_sections", True)),
                    source=ed.get("source") or "",
                    comments=ed.get("comments") or "",
                    link=ed.get("link") or f"{CDN_BASE}/editions/{ed['name']}.json",
                    link_min=ed.get("linkmin") or f"{CDN_BASE}/editions/{ed['name']}.min.json",
                    is_diacritics_removed=ed["name"].endswith("1"),
                )
                for ed in raw_editions
            ]
            languages = sorted({ed.language for ed in editions})
            col_info = info_raw.get(col_id, {}).get("metadata", {})
            sections_map = col_info.get("sections", {})
            non_empty_sections = [k for k, v in sections_map.items() if str(v).strip() or k != "0"]
            last_hadith = col_info.get("last_hadithnumber")
            collections.append(
                HadithCollectionSchema(
                    id=col_id,
                    name=col_data.get("name", col_id),
                    provider_id=PROVIDER_ID,
                    editions=editions,
                    available_languages=languages,
                    total_sections=len(non_empty_sections) if non_empty_sections else None,
                    total_hadiths=int(last_hadith) if isinstance(last_hadith, (int, float)) else None,
                )
            )
        return collections

    def _pick_arabic_edition(
        self, collection: HadithCollectionSchema, prefer_no_diacritics: bool = False
    ) -> HadithEditionSchema | None:
        arabic_editions = [ed for ed in collection.editions if ed.language.lower() == "arabic"]
        if not arabic_editions:
            return None
        for ed in arabic_editions:
            if ed.is_diacritics_removed == prefer_no_diacritics:
                return ed
        return arabic_editions[0]

    def _pick_translation_edition(
        self, collection: HadithCollectionSchema, language: str
    ) -> HadithEditionSchema | None:
        target = language.strip().lower()
        if not target or target == "arabic":
            return None
        for ed in collection.editions:
            if ed.language.lower() == target:
                return ed
        return None

    async def _get_collection(self, collection_id: str) -> HadithCollectionSchema:
        collections = await self.list_collections()
        for col in collections:
            if col.id == collection_id:
                return col
        raise ApiError(
            status_code=404,
            code="HADITH_COLLECTION_NOT_FOUND",
            message=f"Hadith collection '{collection_id}' was not found.",
        )

    async def list_sections(self, collection_id: str) -> list[HadithSectionSchema]:
        await self._get_collection(collection_id)
        info_raw = await self._get_raw_info()
        meta = info_raw.get(collection_id, {}).get("metadata", {})
        sections_map: dict[str, str] = meta.get("sections", {})
        details_map: dict[str, dict[str, Any]] = meta.get("section_detail", {})

        sections: list[HadithSectionSchema] = []
        for key, title in sections_map.items():
            try:
                sec_num = int(key)
            except ValueError:
                continue
            if sec_num == 0 and not str(title).strip():
                continue
            detail = details_map.get(key, {})
            sections.append(
                HadithSectionSchema(
                    section_number=sec_num,
                    name=str(title).strip() or f"Book {sec_num}",
                    hadith_number_first=detail.get("hadithnumber_first"),
                    hadith_number_last=detail.get("hadithnumber_last"),
                    arabic_number_first=detail.get("arabicnumber_first"),
                    arabic_number_last=detail.get("arabicnumber_last"),
                )
            )
        sections.sort(key=lambda s: s.section_number)
        return sections

    def _build_hadith_item(
        self,
        collection: HadithCollectionSchema,
        arabic_raw: dict[str, Any] | None,
        trans_raw: dict[str, Any] | None,
        arabic_ed: HadithEditionSchema | None,
        trans_ed: HadithEditionSchema | None,
        section_number: int | None,
        section_name: str | None,
    ) -> HadithItemSchema:
        primary = trans_raw or arabic_raw or {}
        hadith_num = int(primary.get("hadithnumber", 0))
        arabic_num_val = primary.get("arabicnumber")
        arabic_num = int(arabic_num_val) if isinstance(arabic_num_val, (int, float)) else None
        ref_raw = primary.get("reference") or {}
        raw_grades = (
            (trans_raw or {}).get("grades")
            or (arabic_raw or {}).get("grades")
            or []
        )
        grades = [
            HadithScholarlyGradeSchema(
                scholar_name=str(g.get("name", "Unknown Scholar")).strip(),
                grade=str(g.get("grade", "")).strip(),
                provenance="scholarly_source_metadata",
            )
            for g in raw_grades
            if isinstance(g, dict) and g.get("grade")
        ]

        return HadithItemSchema(
            id=f"{PROVIDER_ID}:{collection.id}:{hadith_num}",
            provider_id=PROVIDER_ID,
            collection_id=collection.id,
            collection_name=collection.name,
            section_number=section_number,
            section_name=section_name,
            hadith_number=hadith_num,
            arabic_number=arabic_num,
            reference=HadithReferenceSchema(
                book=ref_raw.get("book"),
                hadith=ref_raw.get("hadith"),
                hadith_number=hadith_num,
                arabic_number=arabic_num,
            ),
            arabic_text=(arabic_raw or {}).get("text"),
            arabic_edition=arabic_ed.name if arabic_ed else None,
            translated_text=(trans_raw or {}).get("text") if trans_ed else None,
            translation_edition=trans_ed.name if trans_ed else None,
            translation_language=trans_ed.language if trans_ed else None,
            translation_direction=trans_ed.direction if trans_ed else None,
            scholarly_grades=grades,
            ai_assessment=None,
            source_metadata=HadithSourceMetadataSchema(
                provider_id=PROVIDER_ID,
                provider_name=self.metadata.name,
                license=self.metadata.license,
                arabic_edition=arabic_ed.name if arabic_ed else None,
                translation_edition=trans_ed.name if trans_ed else None,
                original_source=(trans_ed.source if trans_ed else "")
                or (arabic_ed.source if arabic_ed else ""),
                comments=(trans_ed.comments if trans_ed else "")
                or (arabic_ed.comments if arabic_ed else ""),
            ),
        )

    async def get_section_hadiths(
        self,
        collection_id: str,
        section_number: int,
        language: str = "English",
        page: int = 1,
        per_page: int = 25,
    ) -> HadithSectionResponseSchema:
        collection = await self._get_collection(collection_id)
        sections = await self.list_sections(collection_id)
        section_obj = next(
            (s for s in sections if s.section_number == section_number),
            HadithSectionSchema(section_number=section_number, name=f"Book {section_number}"),
        )

        arabic_ed = self._pick_arabic_edition(collection, prefer_no_diacritics=False)
        trans_ed = self._pick_translation_edition(collection, language)
        warnings: list[str] = []
        if language.lower() != "arabic" and trans_ed is None:
            warnings.append(
                f"Translation in '{language}' is not available for {collection.name}. Showing Arabic text only."
            )

        arabic_payload: dict[str, Any] = {}
        trans_payload: dict[str, Any] = {}

        if arabic_ed and trans_ed:
            arabic_payload, trans_payload = await asyncio.gather(
                self._get_edition_section(arabic_ed.name, section_number),
                self._get_edition_section(trans_ed.name, section_number),
            )
        elif arabic_ed:
            arabic_payload = await self._get_edition_section(arabic_ed.name, section_number)
        elif trans_ed:
            trans_payload = await self._get_edition_section(trans_ed.name, section_number)

        ar_list: list[dict[str, Any]] = arabic_payload.get("hadiths", [])
        tr_list: list[dict[str, Any]] = trans_payload.get("hadiths", [])

        ar_by_num = {h.get("hadithnumber"): h for h in ar_list if h.get("hadithnumber") is not None}
        tr_by_num = {h.get("hadithnumber"): h for h in tr_list if h.get("hadithnumber") is not None}

        ordered_nums = list(
            dict.fromkeys(
                [h.get("hadithnumber") for h in (ar_list or tr_list) if h.get("hadithnumber") is not None]
            )
        )
        total = len(ordered_nums)
        total_pages = max(1, math.ceil(total / per_page))
        safe_page = min(max(1, page), total_pages)
        start = (safe_page - 1) * per_page
        page_nums = ordered_nums[start : start + per_page]

        sec_meta_name = (
            (trans_payload.get("metadata", {}).get("section") or {}).get(str(section_number))
            or (arabic_payload.get("metadata", {}).get("section") or {}).get(str(section_number))
            or section_obj.name
        )
        section_obj.name = str(sec_meta_name)

        items = [
            self._build_hadith_item(
                collection=collection,
                arabic_raw=ar_by_num.get(num),
                trans_raw=tr_by_num.get(num),
                arabic_ed=arabic_ed,
                trans_ed=trans_ed,
                section_number=section_number,
                section_name=section_obj.name,
            )
            for num in page_nums
        ]

        return HadithSectionResponseSchema(
            collection=collection,
            section=section_obj,
            hadiths=items,
            page=safe_page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
            warnings=warnings,
        )

    async def get_hadith_by_number(
        self,
        collection_id: str,
        hadith_number: int,
        language: str = "English",
    ) -> HadithItemSchema | None:
        collection = await self._get_collection(collection_id)
        arabic_ed = self._pick_arabic_edition(collection, prefer_no_diacritics=False)
        trans_ed = self._pick_translation_edition(collection, language)

        async def _fetch_single(ed: HadithEditionSchema | None) -> dict[str, Any] | None:
            if ed is None:
                return None
            try:
                return await self._fetch_json_with_fallback(
                    f"single_{ed.name}_{hadith_number}",
                    f"{CDN_BASE}/editions/{ed.name}/{hadith_number}.min.json",
                    f"{CDN_BASE}/editions/{ed.name}/{hadith_number}.json",
                    CORPUS_TTL_SECONDS,
                )
            except ApiError:
                return None

        ar_data, tr_data = await asyncio.gather(_fetch_single(arabic_ed), _fetch_single(trans_ed))
        if not ar_data and not tr_data:
            return None

        ar_hadith = (ar_data or {}).get("hadiths", [None])[0]
        tr_hadith = (tr_data or {}).get("hadiths", [None])[0]
        if not ar_hadith and not tr_hadith:
            return None

        sec_map = (tr_data or ar_data or {}).get("metadata", {}).get("section", {})
        sec_num: int | None = None
        sec_name: str | None = None
        if isinstance(sec_map, dict) and sec_map:
            first_key = next(iter(sec_map.keys()))
            try:
                sec_num = int(first_key)
            except ValueError:
                sec_num = None
            sec_name = str(sec_map[first_key])

        return self._build_hadith_item(
            collection=collection,
            arabic_raw=ar_hadith,
            trans_raw=tr_hadith,
            arabic_ed=arabic_ed,
            trans_ed=trans_ed,
            section_number=sec_num,
            section_name=sec_name,
        )

    async def search(
        self,
        query: str = "",
        collection_id: str | None = None,
        book_number: int | None = None,
        hadith_number: int | None = None,
        language: str = "English",
        page: int = 1,
        per_page: int = 20,
    ) -> HadithSearchResponseSchema:
        q = query.strip()
        target_collection_id = collection_id or "bukhari"
        collection = await self._get_collection(target_collection_id)
        warnings: list[str] = []

        # 1. Direct Hadith number lookup
        if hadith_number is not None or q.isdigit():
            num = hadith_number if hadith_number is not None else int(q)
            item = await self.get_hadith_by_number(target_collection_id, num, language)
            results = [item] if item else []
            return HadithSearchResponseSchema(
                query=q or str(num),
                match_type="hadith_number",
                total=len(results),
                page=1,
                per_page=per_page,
                total_pages=1,
                results=results,
                warnings=warnings,
            )

        # 2. Book:Hadith reference lookup (e.g., "1:1" or "2:646")
        ref_match = BOOK_HADITH_RE.match(q)
        if ref_match:
            book_num = int(ref_match.group(1))
            hadith_in_book = int(ref_match.group(2))
            sec_res = await self.get_section_hadiths(
                target_collection_id, book_num, language=language, page=1, per_page=500
            )
            matched = [
                h for h in sec_res.hadiths if h.reference.hadith == hadith_in_book
            ]
            return HadithSearchResponseSchema(
                query=q,
                match_type="book_hadith",
                total=len(matched),
                page=1,
                per_page=per_page,
                total_pages=1,
                results=matched,
                warnings=sec_res.warnings,
            )

        # 3. If book_number is given without text query, browse that section
        if book_number is not None and not q:
            sec_res = await self.get_section_hadiths(
                target_collection_id, book_number, language=language, page=page, per_page=per_page
            )
            return HadithSearchResponseSchema(
                query=f"book:{book_number}",
                match_type="browse",
                total=sec_res.total,
                page=sec_res.page,
                per_page=sec_res.per_page,
                total_pages=sec_res.total_pages,
                results=sec_res.hadiths,
                warnings=sec_res.warnings,
            )

        # 4. Full-text search (using cached full edition JSON)
        arabic_ed = self._pick_arabic_edition(collection, prefer_no_diacritics=False)
        arabic_search_ed = self._pick_arabic_edition(collection, prefer_no_diacritics=True) or arabic_ed
        trans_ed = self._pick_translation_edition(collection, language)

        is_arabic_query = bool(ARABIC_CHAR_RE.search(q))
        if not is_arabic_query and trans_ed is None and language.lower() != "arabic":
            warnings.append(
                f"Translation in '{language}' is not available for {collection.name}."
            )

        if book_number is not None:
            sec_res = await self.get_section_hadiths(
                target_collection_id, book_number, language=language, page=1, per_page=1000
            )
            pool = sec_res.hadiths
            norm_q = normalize_arabic_for_search(q) if is_arabic_query else q.lower()
            filtered: list[HadithItemSchema] = []
            for h in pool:
                haystack = (
                    normalize_arabic_for_search(h.arabic_text or "")
                    if is_arabic_query
                    else (h.translated_text or "").lower()
                )
                if norm_q in haystack:
                    filtered.append(h)
            total = len(filtered)
            total_pages = max(1, math.ceil(total / per_page))
            safe_page = min(max(1, page), total_pages)
            start = (safe_page - 1) * per_page
            return HadithSearchResponseSchema(
                query=q,
                match_type="text",
                total=total,
                page=safe_page,
                per_page=per_page,
                total_pages=total_pages,
                results=filtered[start : start + per_page],
                warnings=warnings,
            )

        # Whole-collection cached text search
        search_ed = arabic_search_ed if is_arabic_query else (trans_ed or arabic_search_ed)
        if search_ed is None:
            return HadithSearchResponseSchema(
                query=q,
                match_type="text",
                total=0,
                page=1,
                per_page=per_page,
                total_pages=1,
                results=[],
                warnings=warnings,
            )

        full_search_data = await self._get_full_edition(search_ed.name)
        norm_q = normalize_arabic_for_search(q) if is_arabic_query else q.lower()
        matched_nums: list[int] = []
        for h in full_search_data.get("hadiths", []):
            text = str(h.get("text") or "")
            haystack = normalize_arabic_for_search(text) if is_arabic_query else text.lower()
            if norm_q in haystack and h.get("hadithnumber") is not None:
                matched_nums.append(int(h["hadithnumber"]))

        total = len(matched_nums)
        total_pages = max(1, math.ceil(total / per_page))
        safe_page = min(max(1, page), total_pages)
        start = (safe_page - 1) * per_page
        page_nums = set(matched_nums[start : start + per_page])

        if not page_nums:
            return HadithSearchResponseSchema(
                query=q,
                match_type="text",
                total=total,
                page=safe_page,
                per_page=per_page,
                total_pages=total_pages,
                results=[],
                warnings=warnings,
            )

        # Hydrate matched page with both Arabic (with diacritics) and translation
        ar_full, tr_full = await asyncio.gather(
            self._get_full_edition(arabic_ed.name) if arabic_ed else asyncio.sleep(0, result={}),
            self._get_full_edition(trans_ed.name) if trans_ed else asyncio.sleep(0, result={}),
        )
        ar_map = {
            int(h["hadithnumber"]): h
            for h in (ar_full or {}).get("hadiths", [])
            if h.get("hadithnumber") in page_nums
        }
        tr_map = {
            int(h["hadithnumber"]): h
            for h in (tr_full or {}).get("hadiths", [])
            if h.get("hadithnumber") in page_nums
        }
        sections_meta = (tr_full or ar_full or {}).get("metadata", {}).get("sections", {})

        results: list[HadithItemSchema] = []
        for num in matched_nums[start : start + per_page]:
            ar_h = ar_map.get(num)
            tr_h = tr_map.get(num)
            ref_book = ((tr_h or ar_h or {}).get("reference") or {}).get("book")
            sec_name = sections_meta.get(str(ref_book)) if ref_book is not None else None
            results.append(
                self._build_hadith_item(
                    collection=collection,
                    arabic_raw=ar_h,
                    trans_raw=tr_h,
                    arabic_ed=arabic_ed,
                    trans_ed=trans_ed,
                    section_number=ref_book,
                    section_name=sec_name,
                )
            )

        return HadithSearchResponseSchema(
            query=q,
            match_type="text",
            total=total,
            page=safe_page,
            per_page=per_page,
            total_pages=total_pages,
            results=results,
            warnings=warnings,
        )
