import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Profile(Base):
    """Public profile metadata mirrored from Supabase auth.users."""

    __tablename__ = "profiles"
    __table_args__ = (
        CheckConstraint(
            "preferred_language IN ('en', 'ar', 'ur', 'hi')",
            name="ck_profiles_preferred_language",
        ),
        CheckConstraint(
            "theme IN ('light', 'dark', 'system')",
            name="ck_profiles_theme",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(8), nullable=False, default="en")
    theme: Mapped[str] = mapped_column(String(16), nullable=False, default="system")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class UserPreference(Base):
    """Per-user reading, typography, language, and theme preferences."""

    __tablename__ = "user_preferences"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_user_preferences_user_id"),
        CheckConstraint(
            "language IN ('en', 'ar', 'ur', 'hi')",
            name="ck_user_preferences_language",
        ),
        CheckConstraint(
            "theme IN ('light', 'dark', 'system')",
            name="ck_user_preferences_theme",
        ),
        CheckConstraint(
            "font_size IN ('sm', 'md', 'lg', 'xl')",
            name="ck_user_preferences_font_size",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False
    )
    language: Mapped[str] = mapped_column(String(8), nullable=False, default="en")
    theme: Mapped[str] = mapped_column(String(16), nullable=False, default="system")
    font_size: Mapped[str] = mapped_column(String(8), nullable=False, default="md")
    reading_preferences: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        nullable=False,
        default=lambda: {
            "show_translation": True,
            "show_transliteration": False,
            "arabic_font_scale": 1.0,
        },
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class UserBookmark(Base):
    """Saved bookmarks across Quran, Hadith, Tafseer, and AI Research."""

    __tablename__ = "user_bookmarks"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "content_type", "content_id", name="uq_user_bookmarks_user_content"
        ),
        CheckConstraint(
            "content_type IN ('quran', 'hadith', 'tafseer', 'research')",
            name="ck_user_bookmarks_content_type",
        ),
        Index("ix_user_bookmarks_user_created", "user_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False
    )
    content_type: Mapped[str] = mapped_column(String(24), nullable=False)
    content_id: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class UserReadingProgress(Base):
    """Latest Quran reading position per user."""

    __tablename__ = "user_reading_progress"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_user_reading_progress_user_id"),
        CheckConstraint(
            "surah_number >= 1 AND surah_number <= 114",
            name="ck_user_reading_progress_surah",
        ),
        CheckConstraint(
            "ayah_number >= 1 AND ayah_number <= 286",
            name="ck_user_reading_progress_ayah",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False
    )
    surah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    ayah_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class SourceRegistry(Base):
    """Authoritative registry of Islamic textual sources and licensing metadata."""

    __tablename__ = "source_registry"
    __table_args__ = (
        UniqueConstraint("source_name", "source_type", name="uq_source_registry_name_type"),
        CheckConstraint(
            "source_type IN ("
            "'quran_edition', 'quran_translation', 'hadith_collection', "
            "'tafseer_work', 'biographical_dictionary', 'scholarly_reference'"
            ")",
            name="ck_source_registry_type",
        ),
        CheckConstraint(
            "verification_status IN ('pending', 'verified', 'under_review', 'rejected')",
            name="ck_source_registry_verification_status",
        ),
        Index("ix_source_registry_type_status", "source_type", "verification_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_name: Mapped[str] = mapped_column(String(200), nullable=False)
    source_type: Mapped[str] = mapped_column(String(40), nullable=False)
    source_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    licence: Mapped[str | None] = mapped_column(String(160), nullable=True)
    attribution_requirements: Mapped[str | None] = mapped_column(Text, nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(24), nullable=False, default="pending"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
