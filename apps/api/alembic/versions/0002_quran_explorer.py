"""Phase 02 Quran Explorer schema.

Revision ID: 0002_quran_explorer
Revises: 0001_initial_schema
Create Date: 2026-12-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002_quran_explorer"
down_revision: str | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "quran_surahs",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("surah_number", sa.SmallInteger(), nullable=False, unique=True),
        sa.Column("arabic_name", sa.String(120), nullable=False),
        sa.Column("transliteration", sa.String(120), nullable=False),
        sa.Column("english_name", sa.String(120), nullable=False),
        sa.Column("english_meaning", sa.String(200), nullable=False),
        sa.Column("ayah_count", sa.SmallInteger(), nullable=False),
        sa.Column("revelation_type", sa.String(16), nullable=False),
        sa.Column("source_metadata", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.CheckConstraint("surah_number >= 1 AND surah_number <= 114", name="ck_surah_number"),
        sa.CheckConstraint(
            "revelation_type IN ('Meccan', 'Medinan')", name="ck_surah_revelation"
        ),
    )

    op.create_table(
        "quran_verses",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "surah_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("quran_surahs.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("surah_number", sa.SmallInteger(), nullable=False),
        sa.Column("ayah_number", sa.SmallInteger(), nullable=False),
        sa.Column("global_ayah_number", sa.SmallInteger(), nullable=False, unique=True),
        sa.Column("verse_key", sa.String(12), nullable=False, unique=True),
        sa.Column("arabic_text", sa.Text(), nullable=False),
        sa.Column("arabic_search_text", sa.Text(), nullable=False),
        sa.Column("juz_number", sa.SmallInteger(), nullable=False),
        sa.Column("page_number", sa.SmallInteger(), nullable=False),
        sa.Column("hizb_number", sa.SmallInteger(), nullable=False),
        sa.Column("sajdah_information", postgresql.JSONB(), nullable=True),
        sa.Column("source_metadata", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint("surah_id", "ayah_number", name="uq_quran_verses_surah_ayah"),
    )
    op.create_index("ix_quran_verses_surah_ayah", "quran_verses", ["surah_number", "ayah_number"])
    op.create_index("ix_quran_verses_juz", "quran_verses", ["juz_number"])
    op.create_index("ix_quran_verses_page", "quran_verses", ["page_number"])

    op.create_table(
        "translations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("external_key", sa.String(64), nullable=False, unique=True),
        sa.Column("language_code", sa.String(8), nullable=False),
        sa.Column("translator_name", sa.String(200), nullable=False),
        sa.Column("translation_name", sa.String(200), nullable=False),
        sa.Column("source", sa.String(200), nullable=False),
        sa.Column("licence", sa.String(200), nullable=False),
        sa.Column("direction", sa.String(3), nullable=False, server_default="ltr"),
        sa.Column("edition_metadata", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
    )

    op.create_table(
        "verse_translations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "verse_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("quran_verses.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "translation_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("translations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("translated_text", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint(
            "verse_id", "translation_id", name="uq_verse_translations_verse_translation"
        ),
    )
    op.create_index("ix_verse_translations_translation", "verse_translations", ["translation_id"])

    op.create_table(
        "reciters",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("external_key", sa.String(80), nullable=False, unique=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("arabic_name", sa.String(200), nullable=True),
        sa.Column("style", sa.String(64), nullable=True),
        sa.Column("language", sa.String(8), nullable=False, server_default="ar"),
        sa.Column("source", sa.String(200), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
    )

    op.create_table(
        "verse_audio",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "verse_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("quran_verses.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "reciter_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("reciters.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("audio_url", sa.Text(), nullable=False),
        sa.Column("duration_ms", sa.Integer(), nullable=True),
        sa.Column("source", sa.String(200), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("timezone('utc', now())"),
        ),
        sa.UniqueConstraint("verse_id", "reciter_id", name="uq_verse_audio_verse_reciter"),
    )

    op.create_table(
        "user_verse_notes",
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
        sa.Column(
            "verse_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("quran_verses.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("verse_key", sa.String(12), nullable=False),
        sa.Column("note", sa.Text(), nullable=False),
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
    )
    op.create_index("ix_user_verse_notes_user_verse", "user_verse_notes", ["user_id", "verse_id"])


def downgrade() -> None:
    op.drop_index("ix_user_verse_notes_user_verse", table_name="user_verse_notes")
    op.drop_table("user_verse_notes")
    op.drop_table("verse_audio")
    op.drop_table("reciters")
    op.drop_index("ix_verse_translations_translation", table_name="verse_translations")
    op.drop_table("verse_translations")
    op.drop_table("translations")
    op.drop_index("ix_quran_verses_page", table_name="quran_verses")
    op.drop_index("ix_quran_verses_juz", table_name="quran_verses")
    op.drop_index("ix_quran_verses_surah_ayah", table_name="quran_verses")
    op.drop_table("quran_verses")
    op.drop_table("quran_surahs")
