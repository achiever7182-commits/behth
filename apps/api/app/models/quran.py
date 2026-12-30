import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _new_id() -> str:
    return str(uuid.uuid4())


class QuranSurah(Base):
    """Canonical metadata for all 114 Surahs."""

    __tablename__ = "quran_surahs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    surah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False, unique=True)
    arabic_name: Mapped[str] = mapped_column(String(120), nullable=False)
    transliteration: Mapped[str] = mapped_column(String(120), nullable=False)
    english_name: Mapped[str] = mapped_column(String(120), nullable=False)
    english_meaning: Mapped[str] = mapped_column(String(200), nullable=False)
    ayah_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    revelation_type: Mapped[str] = mapped_column(String(16), nullable=False)
    source_metadata: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class QuranVerse(Base):
    """Immutable verbatim Arabic Ayah text with separate normalized search column."""

    __tablename__ = "quran_verses"
    __table_args__ = (
        UniqueConstraint("surah_id", "ayah_number", name="uq_quran_verses_surah_ayah"),
        Index("ix_quran_verses_surah_ayah", "surah_number", "ayah_number"),
        Index("ix_quran_verses_juz", "juz_number"),
        Index("ix_quran_verses_page", "page_number"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    surah_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("quran_surahs.id", ondelete="CASCADE"), nullable=False
    )
    surah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    ayah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    global_ayah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False, unique=True)
    verse_key: Mapped[str] = mapped_column(String(12), nullable=False, unique=True)
    arabic_text: Mapped[str] = mapped_column(Text, nullable=False)
    arabic_search_text: Mapped[str] = mapped_column(Text, nullable=False)
    juz_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    page_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    hizb_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    sajdah_information: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    source_metadata: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class QuranTranslation(Base):
    """Registered Quran translation edition metadata."""

    __tablename__ = "translations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    external_key: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    language_code: Mapped[str] = mapped_column(String(8), nullable=False)
    translator_name: Mapped[str] = mapped_column(String(200), nullable=False)
    translation_name: Mapped[str] = mapped_column(String(200), nullable=False)
    source: Mapped[str] = mapped_column(String(200), nullable=False)
    licence: Mapped[str] = mapped_column(String(200), nullable=False)
    direction: Mapped[str] = mapped_column(String(3), nullable=False, default="ltr")
    edition_metadata: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class VerseTranslation(Base):
    """Per-verse translated text stored separately from original Arabic."""

    __tablename__ = "verse_translations"
    __table_args__ = (
        UniqueConstraint(
            "verse_id", "translation_id", name="uq_verse_translations_verse_translation"
        ),
        Index("ix_verse_translations_translation", "translation_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    verse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("quran_verses.id", ondelete="CASCADE"), nullable=False
    )
    translation_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("translations.id", ondelete="CASCADE"), nullable=False
    )
    translated_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Reciter(Base):
    """Legitimate Quran recitation source metadata."""

    __tablename__ = "reciters"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    external_key: Mapped[str] = mapped_column(String(80), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    arabic_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    style: Mapped[str | None] = mapped_column(String(64), nullable=True)
    language: Mapped[str] = mapped_column(String(8), nullable=False, default="ar")
    source: Mapped[str] = mapped_column(String(200), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class VerseAudio(Base):
    """Verse-by-verse audio stream URLs linked to canonical reciters."""

    __tablename__ = "verse_audio"
    __table_args__ = (
        UniqueConstraint("verse_id", "reciter_id", name="uq_verse_audio_verse_reciter"),
        Index("ix_verse_audio_reciter", "reciter_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    verse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("quran_verses.id", ondelete="CASCADE"), nullable=False
    )
    reciter_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("reciters.id", ondelete="CASCADE"), nullable=False
    )
    audio_url: Mapped[str] = mapped_column(Text, nullable=False)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source: Mapped[str] = mapped_column(String(200), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class QuranBookmark(Base):
    """Local/portable bookmark mirror aligned with public.user_bookmarks."""

    __tablename__ = "local_user_bookmarks"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "content_type", "content_id", name="uq_local_bookmarks_user_content"
        ),
        Index("ix_local_bookmarks_user", "user_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False)
    content_type: Mapped[str] = mapped_column(String(24), nullable=False, default="quran")
    content_id: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class QuranReadingProgress(Base):
    """Local/portable reading progress mirror aligned with public.user_reading_progress."""

    __tablename__ = "local_user_reading_progress"
    __table_args__ = (UniqueConstraint("user_id", name="uq_local_progress_user"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False)
    surah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    ayah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class UserVerseNote(Base):
    """Private per-user verse notes aligned with public.user_verse_notes."""

    __tablename__ = "user_verse_notes"
    __table_args__ = (Index("ix_user_verse_notes_user_verse", "user_id", "verse_id"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False)
    verse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("quran_verses.id", ondelete="CASCADE"), nullable=False
    )
    verse_key: Mapped[str] = mapped_column(String(12), nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )
