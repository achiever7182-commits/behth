from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class SurahResponse(BaseModel):
    id: str
    surah_number: int
    arabic_name: str
    transliteration: str
    english_name: str
    english_meaning: str
    ayah_count: int
    revelation_type: str
    source_metadata: dict[str, Any] = Field(default_factory=dict)


class TranslationEditionResponse(BaseModel):
    id: str
    external_key: str
    language_code: str
    translator_name: str
    translation_name: str
    source: str
    licence: str
    direction: str


class ReciterResponse(BaseModel):
    id: str
    external_key: str
    name: str
    arabic_name: str | None = None
    style: str | None = None
    language: str
    source: str


class VerseTranslationItem(BaseModel):
    translation_id: str
    external_key: str
    language_code: str
    translator_name: str
    direction: str
    translated_text: str


class VerseAudioItem(BaseModel):
    reciter_key: str
    reciter_name: str
    audio_url: str
    duration_ms: int | None = None
    source: str


class VerseResponse(BaseModel):
    id: str
    surah_id: str
    surah_number: int
    ayah_number: int
    global_ayah_number: int
    verse_key: str
    arabic_text: str
    juz_number: int
    page_number: int
    hizb_number: int
    sajdah_information: dict[str, Any] | None = None
    translations: list[VerseTranslationItem] = Field(default_factory=list)
    audio: VerseAudioItem | None = None


class PaginatedVersesResponse(BaseModel):
    surah: SurahResponse
    verses: list[VerseResponse]
    page: int
    per_page: int
    total: int
    total_pages: int


class SearchResultItem(BaseModel):
    verse_id: str
    verse_key: str
    surah_number: int
    surah_name: str
    surah_arabic_name: str
    ayah_number: int
    arabic_text: str
    matched_text: str | None = None
    matched_language: str
    translator_name: str | None = None


class QuranSearchResponse(BaseModel):
    query: str
    language: str
    match_type: str
    total: int
    results: list[SearchResultItem]


class BookmarkCreateRequest(BaseModel):
    verse_key: str = Field(pattern=r"^\d{1,3}:\d{1,3}$")


class BookmarkResponse(BaseModel):
    id: str
    content_type: str
    content_id: str
    created_at: datetime


class ProgressUpdateRequest(BaseModel):
    surah_number: int = Field(ge=1, le=114)
    ayah_number: int = Field(ge=1, le=286)


class ProgressResponse(BaseModel):
    surah_number: int
    ayah_number: int
    updated_at: datetime


class NoteCreateRequest(BaseModel):
    verse_key: str = Field(pattern=r"^\d{1,3}:\d{1,3}$")
    note: str = Field(min_length=1, max_length=5000)


class NoteUpdateRequest(BaseModel):
    note: str = Field(min_length=1, max_length=5000)


class NoteResponse(BaseModel):
    id: str
    verse_id: str
    verse_key: str
    note: str
    created_at: datetime
    updated_at: datetime
