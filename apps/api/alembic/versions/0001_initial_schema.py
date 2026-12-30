"""Initial Phase 01 foundation schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute('CREATE EXTENSION IF NOT EXISTS "pgcrypto"')
    op.execute('CREATE EXTENSION IF NOT EXISTS "vector"')

    op.create_table(
        "profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("display_name", sa.String(120), nullable=True),
        sa.Column("preferred_language", sa.String(8), nullable=False, server_default="en"),
        sa.Column("theme", sa.String(16), nullable=False, server_default="system"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.CheckConstraint(
            "preferred_language IN ('en', 'ar', 'ur', 'hi')",
            name="ck_profiles_preferred_language",
        ),
        sa.CheckConstraint(
            "theme IN ('light', 'dark', 'system')",
            name="ck_profiles_theme",
        ),
    )

    op.create_table(
        "user_preferences",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("language", sa.String(8), nullable=False, server_default="en"),
        sa.Column("theme", sa.String(16), nullable=False, server_default="system"),
        sa.Column("font_size", sa.String(8), nullable=False, server_default="md"),
        sa.Column(
            "reading_preferences",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text(
                '\'{"show_translation": true, "show_transliteration": false, "arabic_font_scale": 1.0}\'::jsonb'
            ),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint("user_id", name="uq_user_preferences_user_id"),
        sa.CheckConstraint(
            "language IN ('en', 'ar', 'ur', 'hi')",
            name="ck_user_preferences_language",
        ),
        sa.CheckConstraint(
            "theme IN ('light', 'dark', 'system')",
            name="ck_user_preferences_theme",
        ),
        sa.CheckConstraint(
            "font_size IN ('sm', 'md', 'lg', 'xl')",
            name="ck_user_preferences_font_size",
        ),
    )

    op.create_table(
        "user_bookmarks",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("content_type", sa.String(24), nullable=False),
        sa.Column("content_id", sa.String(128), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint(
            "user_id", "content_type", "content_id", name="uq_user_bookmarks_user_content"
        ),
        sa.CheckConstraint(
            "content_type IN ('quran', 'hadith', 'tafseer', 'research')",
            name="ck_user_bookmarks_content_type",
        ),
    )
    op.create_index("ix_user_bookmarks_user_created", "user_bookmarks", ["user_id", "created_at"])

    op.create_table(
        "user_reading_progress",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("surah_number", sa.SmallInteger(), nullable=False),
        sa.Column("ayah_number", sa.SmallInteger(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint("user_id", name="uq_user_reading_progress_user_id"),
        sa.CheckConstraint(
            "surah_number >= 1 AND surah_number <= 114",
            name="ck_user_reading_progress_surah",
        ),
        sa.CheckConstraint(
            "ayah_number >= 1 AND ayah_number <= 286",
            name="ck_user_reading_progress_ayah",
        ),
    )

    op.create_table(
        "source_registry",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("source_name", sa.String(200), nullable=False),
        sa.Column("source_type", sa.String(40), nullable=False),
        sa.Column("source_url", sa.Text(), nullable=True),
        sa.Column("licence", sa.String(160), nullable=True),
        sa.Column("attribution_requirements", sa.Text(), nullable=True),
        sa.Column("verification_status", sa.String(24), nullable=False, server_default="pending"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint("source_name", "source_type", name="uq_source_registry_name_type"),
        sa.CheckConstraint(
            "source_type IN ("
            "'quran_edition', 'quran_translation', 'hadith_collection', "
            "'tafseer_work', 'biographical_dictionary', 'scholarly_reference'"
            ")",
            name="ck_source_registry_type",
        ),
        sa.CheckConstraint(
            "verification_status IN ('pending', 'verified', 'under_review', 'rejected')",
            name="ck_source_registry_verification_status",
        ),
    )
    op.create_index(
        "ix_source_registry_type_status", "source_registry", ["source_type", "verification_status"]
    )


def downgrade() -> None:
    op.drop_index("ix_source_registry_type_status", table_name="source_registry")
    op.drop_table("source_registry")
    op.drop_table("user_reading_progress")
    op.drop_index("ix_user_bookmarks_user_created", table_name="user_bookmarks")
    op.drop_table("user_bookmarks")
    op.drop_table("user_preferences")
    op.drop_table("profiles")
