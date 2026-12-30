import math

from fastapi import APIRouter, Depends, Header, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.errors import ApiError
from app.models.quran import (
    QuranBookmark,
    QuranReadingProgress,
    QuranSurah,
    QuranTranslation,
    QuranVerse,
    Reciter,
    UserVerseNote,
    VerseAudio,
    VerseTranslation,
)
from app.modules.quran.normalize import normalize_arabic_for_search, parse_verse_reference
from app.schemas.quran import (
    BookmarkCreateRequest,
    BookmarkResponse,
    NoteCreateRequest,
    NoteResponse,
    NoteUpdateRequest,
    PaginatedVersesResponse,
    ProgressResponse,
    ProgressUpdateRequest,
    QuranSearchResponse,
    ReciterResponse,
    SearchResultItem,
    SurahResponse,
    TranslationEditionResponse,
    VerseAudioItem,
    VerseResponse,
    VerseTranslationItem,
)

router = APIRouter(prefix="/api/v1/quran", tags=["Quran"])


def _resolve_user_id(x_user_id: str | None = Header(default=None, alias="X-User-Id")) -> str:
    """Resolve authenticated user scope.

    In production behind Supabase Auth, enforce verified JWT `sub` extraction.
    """
    cleaned = (x_user_id or "").strip()
    if cleaned:
        return cleaned[:64]
    return "local-reader"


def _surah_to_schema(s: QuranSurah) -> SurahResponse:
    return SurahResponse(
        id=s.id,
        surah_number=s.surah_number,
        arabic_name=s.arabic_name,
        transliteration=s.transliteration,
        english_name=s.english_name,
        english_meaning=s.english_meaning,
        ayah_count=s.ayah_count,
        revelation_type=s.revelation_type,
        source_metadata=s.source_metadata or {},
    )


def _hydrate_verses(
    db: Session,
    verses: list[QuranVerse],
    translation_keys: list[str],
    reciter_key: str | None,
) -> list[VerseResponse]:
    if not verses:
        return []

    verse_ids = [v.id for v in verses]
    translations_by_verse: dict[str, list[VerseTranslationItem]] = {vid: [] for vid in verse_ids}

    if translation_keys:
        t_rows = db.execute(
            select(VerseTranslation, QuranTranslation)
            .join(QuranTranslation, VerseTranslation.translation_id == QuranTranslation.id)
            .where(
                VerseTranslation.verse_id.in_(verse_ids),
                QuranTranslation.external_key.in_(translation_keys),
            )
        ).all()
        order_map = {key: idx for idx, key in enumerate(translation_keys)}
        for vt, tr in t_rows:
            translations_by_verse[vt.verse_id].append(
                VerseTranslationItem(
                    translation_id=tr.id,
                    external_key=tr.external_key,
                    language_code=tr.language_code,
                    translator_name=tr.translator_name,
                    direction=tr.direction,
                    translated_text=vt.translated_text,
                )
            )
        for vid in translations_by_verse:
            translations_by_verse[vid].sort(key=lambda x: order_map.get(x.external_key, 999))

    audio_by_verse: dict[str, VerseAudioItem] = {}
    if reciter_key:
        a_rows = db.execute(
            select(VerseAudio, Reciter)
            .join(Reciter, VerseAudio.reciter_id == Reciter.id)
            .where(
                VerseAudio.verse_id.in_(verse_ids),
                Reciter.external_key == reciter_key,
            )
        ).all()
        for va, rec in a_rows:
            audio_by_verse[va.verse_id] = VerseAudioItem(
                reciter_key=rec.external_key,
                reciter_name=rec.name,
                audio_url=va.audio_url,
                duration_ms=va.duration_ms,
                source=va.source,
            )

    return [
        VerseResponse(
            id=v.id,
            surah_id=v.surah_id,
            surah_number=v.surah_number,
            ayah_number=v.ayah_number,
            global_ayah_number=v.global_ayah_number,
            verse_key=v.verse_key,
            arabic_text=v.arabic_text,
            juz_number=v.juz_number,
            page_number=v.page_number,
            hizb_number=v.hizb_number,
            sajdah_information=v.sajdah_information,
            translations=translations_by_verse.get(v.id, []),
            audio=audio_by_verse.get(v.id),
        )
        for v in verses
    ]


@router.get("/surahs", response_model=list[SurahResponse])
def list_surahs(db: Session = Depends(get_db)) -> list[SurahResponse]:
    surahs = db.scalars(select(QuranSurah).order_by(QuranSurah.surah_number.asc())).all()
    return [_surah_to_schema(s) for s in surahs]


@router.get("/surahs/{surah_number}", response_model=SurahResponse)
def get_surah(surah_number: int, db: Session = Depends(get_db)) -> SurahResponse:
    if not 1 <= surah_number <= 114:
        raise ApiError("INVALID_SURAH", "Surah number must be between 1 and 114.", 400)
    surah = db.scalar(select(QuranSurah).where(QuranSurah.surah_number == surah_number))
    if surah is None:
        raise ApiError("SURAH_NOT_FOUND", f"Surah {surah_number} not found.", 404)
    return _surah_to_schema(surah)


@router.get("/surahs/{surah_number}/verses", response_model=PaginatedVersesResponse)
def get_surah_verses(
    surah_number: int,
    translations: str = Query(
        default="en.sahih", description="Comma-separated translation external keys."
    ),
    reciter: str = Query(default="ar.alafasy", description="Reciter external key."),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=1, le=300),
    db: Session = Depends(get_db),
) -> PaginatedVersesResponse:
    if not 1 <= surah_number <= 114:
        raise ApiError("INVALID_SURAH", "Surah number must be between 1 and 114.", 400)
    surah = db.scalar(select(QuranSurah).where(QuranSurah.surah_number == surah_number))
    if surah is None:
        raise ApiError("SURAH_NOT_FOUND", f"Surah {surah_number} not found.", 404)

    total = (
        db.scalar(select(func.count(QuranVerse.id)).where(QuranVerse.surah_number == surah_number))
        or 0
    )
    offset = (page - 1) * per_page
    verses = list(
        db.scalars(
            select(QuranVerse)
            .where(QuranVerse.surah_number == surah_number)
            .order_by(QuranVerse.ayah_number.asc())
            .offset(offset)
            .limit(per_page)
        ).all()
    )

    translation_keys = [k.strip() for k in translations.split(",") if k.strip()]
    hydrated = _hydrate_verses(db, verses, translation_keys, reciter.strip() or None)
    total_pages = max(1, math.ceil(total / per_page))

    return PaginatedVersesResponse(
        surah=_surah_to_schema(surah),
        verses=hydrated,
        page=page,
        per_page=per_page,
        total=total,
        total_pages=total_pages,
    )


@router.get("/verses/{surah_number}/{ayah_number}", response_model=VerseResponse)
def get_single_verse(
    surah_number: int,
    ayah_number: int,
    translations: str = Query(default="en.sahih,ur.jalandhry,hi.hindi"),
    reciter: str = Query(default="ar.alafasy"),
    db: Session = Depends(get_db),
) -> VerseResponse:
    verse = db.scalar(
        select(QuranVerse).where(
            QuranVerse.surah_number == surah_number,
            QuranVerse.ayah_number == ayah_number,
        )
    )
    if verse is None:
        raise ApiError("VERSE_NOT_FOUND", f"Verse {surah_number}:{ayah_number} not found.", 404)
    translation_keys = [k.strip() for k in translations.split(",") if k.strip()]
    return _hydrate_verses(db, [verse], translation_keys, reciter.strip() or None)[0]


@router.get("/translations", response_model=list[TranslationEditionResponse])
def list_translations(
    language: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[TranslationEditionResponse]:
    stmt = select(QuranTranslation).order_by(
        QuranTranslation.language_code.asc(), QuranTranslation.translator_name.asc()
    )
    if language and language.strip():
        stmt = stmt.where(QuranTranslation.language_code == language.strip().lower())
    rows = db.scalars(stmt).all()
    return [
        TranslationEditionResponse(
            id=r.id,
            external_key=r.external_key,
            language_code=r.language_code,
            translator_name=r.translator_name,
            translation_name=r.translation_name,
            source=r.source,
            licence=r.licence,
            direction=r.direction,
        )
        for r in rows
    ]


@router.get("/reciters", response_model=list[ReciterResponse])
def list_reciters(db: Session = Depends(get_db)) -> list[ReciterResponse]:
    rows = db.scalars(select(Reciter).order_by(Reciter.name.asc())).all()
    return [
        ReciterResponse(
            id=r.id,
            external_key=r.external_key,
            name=r.name,
            arabic_name=r.arabic_name,
            style=r.style,
            language=r.language,
            source=r.source,
        )
        for r in rows
    ]


@router.get("/audio/{surah_number}/{ayah_number}", response_model=VerseAudioItem)
def get_verse_audio(
    surah_number: int,
    ayah_number: int,
    reciter: str = Query(default="ar.alafasy"),
    db: Session = Depends(get_db),
) -> VerseAudioItem:
    row = db.execute(
        select(VerseAudio, Reciter)
        .join(QuranVerse, VerseAudio.verse_id == QuranVerse.id)
        .join(Reciter, VerseAudio.reciter_id == Reciter.id)
        .where(
            QuranVerse.surah_number == surah_number,
            QuranVerse.ayah_number == ayah_number,
            Reciter.external_key == reciter,
        )
    ).first()
    if row is None:
        raise ApiError(
            "AUDIO_NOT_FOUND",
            f"Audio for {surah_number}:{ayah_number} ({reciter}) not found.",
            404,
        )
    va, rec = row
    return VerseAudioItem(
        reciter_key=rec.external_key,
        reciter_name=rec.name,
        audio_url=va.audio_url,
        duration_ms=va.duration_ms,
        source=va.source,
    )


@router.get("/search", response_model=QuranSearchResponse)
def search_quran(
    q: str = Query(..., min_length=1, max_length=200),
    language: str = Query(default="all", pattern="^(all|ar|en|ur|hi)$"),
    limit: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
) -> QuranSearchResponse:
    cleaned = q.strip()
    if not cleaned:
        return QuranSearchResponse(
            query=q, language=language, match_type="empty", total=0, results=[]
        )

    # 1. Direct verse reference lookup (e.g., 2:255, 18:10, 112:1)
    ref = parse_verse_reference(cleaned)
    if ref is not None:
        s_num, a_num = ref
        row = db.execute(
            select(QuranVerse, QuranSurah)
            .join(QuranSurah, QuranVerse.surah_id == QuranSurah.id)
            .where(QuranVerse.surah_number == s_num, QuranVerse.ayah_number == a_num)
        ).first()
        if row is None:
            return QuranSearchResponse(
                query=cleaned, language=language, match_type="reference", total=0, results=[]
            )
        verse, surah = row
        tr_row = db.execute(
            select(VerseTranslation, QuranTranslation)
            .join(QuranTranslation, VerseTranslation.translation_id == QuranTranslation.id)
            .where(
                VerseTranslation.verse_id == verse.id,
                QuranTranslation.external_key == "en.sahih",
            )
        ).first()
        return QuranSearchResponse(
            query=cleaned,
            language=language,
            match_type="reference",
            total=1,
            results=[
                SearchResultItem(
                    verse_id=verse.id,
                    verse_key=verse.verse_key,
                    surah_number=surah.surah_number,
                    surah_name=surah.transliteration,
                    surah_arabic_name=surah.arabic_name,
                    ayah_number=verse.ayah_number,
                    arabic_text=verse.arabic_text,
                    matched_text=tr_row[0].translated_text if tr_row else None,
                    matched_language="en" if tr_row else "ar",
                    translator_name=tr_row[1].translator_name if tr_row else None,
                )
            ],
        )

    # 2. Arabic normalized search (never mutating stored arabic_text)
    has_arabic = any("\u0600" <= ch <= "\u06ff" for ch in cleaned)
    if language == "ar" or (language == "all" and has_arabic):
        norm = normalize_arabic_for_search(cleaned)
        if not norm:
            return QuranSearchResponse(
                query=cleaned, language=language, match_type="arabic", total=0, results=[]
            )
        rows = db.execute(
            select(QuranVerse, QuranSurah)
            .join(QuranSurah, QuranVerse.surah_id == QuranSurah.id)
            .where(QuranVerse.arabic_search_text.contains(norm))
            .order_by(QuranVerse.global_ayah_number.asc())
            .limit(limit)
        ).all()
        if rows or language == "ar":
            return QuranSearchResponse(
                query=cleaned,
                language="ar",
                match_type="arabic_normalized",
                total=len(rows),
                results=[
                    SearchResultItem(
                        verse_id=v.id,
                        verse_key=v.verse_key,
                        surah_number=s.surah_number,
                        surah_name=s.transliteration,
                        surah_arabic_name=s.arabic_name,
                        ayah_number=v.ayah_number,
                        arabic_text=v.arabic_text,
                        matched_text=None,
                        matched_language="ar",
                        translator_name=None,
                    )
                    for v, s in rows
                ],
            )

    # 3. Multilingual translation search (English, Urdu, Hindi)
    stmt = (
        select(VerseTranslation, QuranTranslation, QuranVerse, QuranSurah)
        .join(QuranTranslation, VerseTranslation.translation_id == QuranTranslation.id)
        .join(QuranVerse, VerseTranslation.verse_id == QuranVerse.id)
        .join(QuranSurah, QuranVerse.surah_id == QuranSurah.id)
        .where(
            or_(
                VerseTranslation.translated_text.ilike(f"%{cleaned}%"),
            )
        )
    )
    if language in ("en", "ur", "hi"):
        stmt = stmt.where(QuranTranslation.language_code == language)

    rows = db.execute(
        stmt.order_by(QuranVerse.global_ayah_number.asc()).limit(limit * 2)
    ).all()

    seen_keys: set[str] = set()
    results: list[SearchResultItem] = []
    for vt, tr, v, s in rows:
        if v.verse_key in seen_keys:
            continue
        seen_keys.add(v.verse_key)
        results.append(
            SearchResultItem(
                verse_id=v.id,
                verse_key=v.verse_key,
                surah_number=s.surah_number,
                surah_name=s.transliteration,
                surah_arabic_name=s.arabic_name,
                ayah_number=v.ayah_number,
                arabic_text=v.arabic_text,
                matched_text=vt.translated_text,
                matched_language=tr.language_code,
                translator_name=tr.translator_name,
            )
        )
        if len(results) >= limit:
            break

    return QuranSearchResponse(
        query=cleaned,
        language=language,
        match_type="translation_text",
        total=len(results),
        results=results,
    )


# -----------------------------------------------------------------------------
# Bookmarks
# -----------------------------------------------------------------------------
@router.get("/bookmarks", response_model=list[BookmarkResponse])
def list_bookmarks(
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> list[BookmarkResponse]:
    rows = db.scalars(
        select(QuranBookmark)
        .where(QuranBookmark.user_id == user_id, QuranBookmark.content_type == "quran")
        .order_by(QuranBookmark.created_at.desc())
    ).all()
    return [
        BookmarkResponse(
            id=r.id,
            content_type=r.content_type,
            content_id=r.content_id,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/bookmarks", response_model=BookmarkResponse, status_code=status.HTTP_201_CREATED)
def create_bookmark(
    payload: BookmarkCreateRequest,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> BookmarkResponse:
    verse = db.scalar(select(QuranVerse).where(QuranVerse.verse_key == payload.verse_key))
    if verse is None:
        raise ApiError("VERSE_NOT_FOUND", f"Verse {payload.verse_key} not found.", 404)

    existing = db.scalar(
        select(QuranBookmark).where(
            QuranBookmark.user_id == user_id,
            QuranBookmark.content_type == "quran",
            QuranBookmark.content_id == payload.verse_key,
        )
    )
    if existing is not None:
        return BookmarkResponse(
            id=existing.id,
            content_type=existing.content_type,
            content_id=existing.content_id,
            created_at=existing.created_at,
        )

    bm = QuranBookmark(user_id=user_id, content_type="quran", content_id=payload.verse_key)
    db.add(bm)
    db.commit()
    db.refresh(bm)
    return BookmarkResponse(
        id=bm.id,
        content_type=bm.content_type,
        content_id=bm.content_id,
        created_at=bm.created_at,
    )


@router.delete("/bookmarks/{bookmark_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bookmark(
    bookmark_id: str,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> None:
    bm = db.scalar(
        select(QuranBookmark).where(
            QuranBookmark.id == bookmark_id,
            QuranBookmark.user_id == user_id,
        )
    )
    if bm is None:
        raise ApiError("BOOKMARK_NOT_FOUND", "Bookmark not found.", 404)
    db.delete(bm)
    db.commit()


# -----------------------------------------------------------------------------
# Reading Progress
# -----------------------------------------------------------------------------
@router.get("/progress", response_model=ProgressResponse | None)
def get_progress(
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> ProgressResponse | None:
    row = db.scalar(select(QuranReadingProgress).where(QuranReadingProgress.user_id == user_id))
    if row is None:
        return None
    return ProgressResponse(
        surah_number=row.surah_number,
        ayah_number=row.ayah_number,
        updated_at=row.updated_at,
    )


@router.put("/progress", response_model=ProgressResponse)
def update_progress(
    payload: ProgressUpdateRequest,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> ProgressResponse:
    verse = db.scalar(
        select(QuranVerse).where(
            QuranVerse.surah_number == payload.surah_number,
            QuranVerse.ayah_number == payload.ayah_number,
        )
    )
    if verse is None:
        raise ApiError(
            "VERSE_NOT_FOUND",
            f"Verse {payload.surah_number}:{payload.ayah_number} not found.",
            404,
        )

    row = db.scalar(select(QuranReadingProgress).where(QuranReadingProgress.user_id == user_id))
    if row is None:
        row = QuranReadingProgress(
            user_id=user_id,
            surah_number=payload.surah_number,
            ayah_number=payload.ayah_number,
        )
        db.add(row)
    else:
        row.surah_number = payload.surah_number
        row.ayah_number = payload.ayah_number
    db.commit()
    db.refresh(row)
    return ProgressResponse(
        surah_number=row.surah_number,
        ayah_number=row.ayah_number,
        updated_at=row.updated_at,
    )


# -----------------------------------------------------------------------------
# Private Verse Notes
# -----------------------------------------------------------------------------
@router.get("/notes", response_model=list[NoteResponse])
def list_notes(
    verse_key: str | None = Query(default=None),
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> list[NoteResponse]:
    stmt = select(UserVerseNote).where(UserVerseNote.user_id == user_id)
    if verse_key and verse_key.strip():
        stmt = stmt.where(UserVerseNote.verse_key == verse_key.strip())
    rows = db.scalars(stmt.order_by(UserVerseNote.updated_at.desc())).all()
    return [
        NoteResponse(
            id=r.id,
            verse_id=r.verse_id,
            verse_key=r.verse_key,
            note=r.note,
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        for r in rows
    ]


@router.post("/notes", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    payload: NoteCreateRequest,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> NoteResponse:
    cleaned = payload.note.strip()
    if not cleaned:
        raise ApiError("EMPTY_NOTE", "Note content cannot be empty.", 400)
    verse = db.scalar(select(QuranVerse).where(QuranVerse.verse_key == payload.verse_key))
    if verse is None:
        raise ApiError("VERSE_NOT_FOUND", f"Verse {payload.verse_key} not found.", 404)

    note = UserVerseNote(
        user_id=user_id,
        verse_id=verse.id,
        verse_key=verse.verse_key,
        note=cleaned,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return NoteResponse(
        id=note.id,
        verse_id=note.verse_id,
        verse_key=note.verse_key,
        note=note.note,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.put("/notes/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: str,
    payload: NoteUpdateRequest,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> NoteResponse:
    cleaned = payload.note.strip()
    if not cleaned:
        raise ApiError("EMPTY_NOTE", "Note content cannot be empty.", 400)
    note = db.scalar(
        select(UserVerseNote).where(UserVerseNote.id == note_id, UserVerseNote.user_id == user_id)
    )
    if note is None:
        raise ApiError("NOTE_NOT_FOUND", "Note not found.", 404)
    note.note = cleaned
    db.commit()
    db.refresh(note)
    return NoteResponse(
        id=note.id,
        verse_id=note.verse_id,
        verse_key=note.verse_key,
        note=note.note,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    note_id: str,
    user_id: str = Depends(_resolve_user_id),
    db: Session = Depends(get_db),
) -> None:
    note = db.scalar(
        select(UserVerseNote).where(UserVerseNote.id == note_id, UserVerseNote.user_id == user_id)
    )
    if note is None:
        raise ApiError("NOTE_NOT_FOUND", "Note not found.", 404)
    db.delete(note)
    db.commit()
