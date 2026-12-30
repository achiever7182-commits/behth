"""Idempotent Quran corpus ingestion pipeline for BAYYINAH (Phase 02).

Data sources (zero LLM generation, zero fabricated text):
- Arabic Uthmani script: Tanzil Project v1.1 via AlQuran Cloud (`quran-uthmani`)
  Licence: Creative Commons Attribution 3.0 (CC BY 3.0) — https://tanzil.net
- Translations:
  - en.sahih: Saheeh International
  - en.pickthall: Mohammed Marmaduke William Pickthall
  - ur.jalandhry: Fateh Muhammad Jalandhry
  - ur.maududi: Abul A'ala Maududi
  - hi.hindi: Suhel Farooq Khan and Saifur Rahman Nadwi
  - hi.farooq: Muhammad Farooq Khan and Muhammad Ahmed
- Audio (verse-by-verse MP3 via Islamic Network CDN / AlQuran Cloud):
  - ar.alafasy: Mishary Rashid Alafasy
  - ar.husary: Mahmoud Khalil Al-Husary
  - ar.abdurrahmaansudais: Abdurrahmaan As-Sudais

Usage:
    apps/api/.venv/Scripts/python apps/api/scripts/ingest_quran.py
"""

from __future__ import annotations

import logging
import sys
from pathlib import Path
from typing import Any

import httpx
from sqlalchemy import func, select
from sqlalchemy.orm import Session

API_ROOT = Path(__file__).resolve().parents[1]
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

from app.core.database import Base, get_effective_database_url, get_engine, session_scope
import app.models  # noqa: F401
import app.models.quran  # noqa: F401
from app.models.quran import (
    QuranSurah,
    QuranTranslation,
    QuranVerse,
    Reciter,
    VerseAudio,
    VerseTranslation,
)
from app.modules.quran.normalize import normalize_arabic_for_search

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger("bayyinah.ingest")

ALQURAN_BASE = "https://api.alquran.cloud/v1"

TRANSLATION_EDITIONS: list[dict[str, str]] = [
    {
        "external_key": "en.sahih",
        "language_code": "en",
        "translator_name": "Saheeh International",
        "translation_name": "Saheeh International",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "CC BY 3.0 (Tanzil attribution; verify commercial terms per edition)",
        "direction": "ltr",
    },
    {
        "external_key": "en.pickthall",
        "language_code": "en",
        "translator_name": "Mohammed Marmaduke William Pickthall",
        "translation_name": "The Meaning of the Glorious Koran",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "Public Domain (1930 edition)",
        "direction": "ltr",
    },
    {
        "external_key": "ur.jalandhry",
        "language_code": "ur",
        "translator_name": "Fateh Muhammad Jalandhry",
        "translation_name": "Fateh Muhammad Jalandhry",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "Attribution required (Tanzil / AlQuran Cloud)",
        "direction": "rtl",
    },
    {
        "external_key": "ur.maududi",
        "language_code": "ur",
        "translator_name": "Abul A'ala Maududi",
        "translation_name": "Tafheem-ul-Quran (Translation)",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "Attribution required (Tanzil / AlQuran Cloud)",
        "direction": "rtl",
    },
    {
        "external_key": "hi.hindi",
        "language_code": "hi",
        "translator_name": "Suhel Farooq Khan and Saifur Rahman Nadwi",
        "translation_name": "Hindi Translation (Khan & Nadwi)",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "Attribution required (Tanzil / AlQuran Cloud)",
        "direction": "ltr",
    },
    {
        "external_key": "hi.farooq",
        "language_code": "hi",
        "translator_name": "Muhammad Farooq Khan and Muhammad Ahmed",
        "translation_name": "Hindi Translation (Farooq & Ahmed)",
        "source": "AlQuran Cloud / Tanzil",
        "licence": "Attribution required (Tanzil / AlQuran Cloud)",
        "direction": "ltr",
    },
]

RECITER_EDITIONS: list[dict[str, str]] = [
    {
        "external_key": "ar.alafasy",
        "name": "Mishary Rashid Alafasy",
        "arabic_name": "مشاري راشد العفاسي",
        "style": "Murattal",
        "source": "Islamic Network CDN / AlQuran Cloud",
    },
    {
        "external_key": "ar.husary",
        "name": "Mahmoud Khalil Al-Husary",
        "arabic_name": "محمود خليل الحصري",
        "style": "Murattal",
        "source": "Islamic Network CDN / AlQuran Cloud",
    },
    {
        "external_key": "ar.abdurrahmaansudais",
        "name": "Abdurrahmaan As-Sudais",
        "arabic_name": "عبد الرحمن السديس",
        "style": "Murattal",
        "source": "Islamic Network CDN / AlQuran Cloud",
    },
]


def _fetch_edition(client: httpx.Client, identifier: str) -> dict[str, Any]:
    url = f"{ALQURAN_BASE}/quran/{identifier}"
    logger.info("Fetching %s ...", url)
    response = client.get(url, timeout=90.0)
    response.raise_for_status()
    payload = response.json()
    if payload.get("code") != 200 or "data" not in payload:
        raise RuntimeError(f"Unexpected API response for {identifier}: {payload.get('status')}")
    return payload["data"]


def _ingest_arabic_and_surahs(session: Session, data: dict[str, Any]) -> dict[str, str]:
    surahs_data: list[dict[str, Any]] = data["surahs"]
    if len(surahs_data) != 114:
        raise RuntimeError(f"Expected 114 surahs, got {len(surahs_data)}")

    existing_surahs = {
        s.surah_number: s for s in session.scalars(select(QuranSurah)).all()
    }
    existing_verses = {
        v.verse_key: v for v in session.scalars(select(QuranVerse)).all()
    }

    verse_id_by_key: dict[str, str] = {}
    new_verses: list[QuranVerse] = []

    for s_raw in surahs_data:
        number = int(s_raw["number"])
        revelation_raw = str(s_raw.get("revelationType", "Meccan"))
        revelation = "Medinan" if "medin" in revelation_raw.lower() else "Meccan"
        ayahs: list[dict[str, Any]] = s_raw["ayahs"]

        surah = existing_surahs.get(number)
        if surah is None:
            surah = QuranSurah(
                surah_number=number,
                arabic_name=str(s_raw["name"]).strip(),
                transliteration=str(s_raw["englishName"]).strip(),
                english_name=str(s_raw["englishName"]).strip(),
                english_meaning=str(s_raw["englishNameTranslation"]).strip(),
                ayah_count=len(ayahs),
                revelation_type=revelation,
                source_metadata={
                    "source": "AlQuran Cloud (quran-uthmani) / Tanzil v1.1",
                    "licence": "CC BY 3.0",
                    "attribution_url": "https://tanzil.net",
                },
            )
            session.add(surah)
            session.flush()
            existing_surahs[number] = surah

        for a_raw in ayahs:
            ayah_num = int(a_raw["numberInSurah"])
            global_num = int(a_raw["number"])
            verse_key = f"{number}:{ayah_num}"
            raw_text = str(a_raw["text"])
            # hizbQuarter is 1..240; map to hizb 1..60
            hizb_quarter = int(a_raw.get("hizbQuarter", 1))
            hizb_number = (hizb_quarter + 3) // 4
            sajda_raw = a_raw.get("sajda")
            sajda_info = sajda_raw if isinstance(sajda_raw, dict) else (
                {"recommended": True} if sajda_raw is True else None
            )

            verse = existing_verses.get(verse_key)
            if verse is None:
                verse = QuranVerse(
                    surah_id=surah.id,
                    surah_number=number,
                    ayah_number=ayah_num,
                    global_ayah_number=global_num,
                    verse_key=verse_key,
                    arabic_text=raw_text,  # verbatim, immutable
                    arabic_search_text=normalize_arabic_for_search(raw_text),
                    juz_number=int(a_raw.get("juz", 1)),
                    page_number=int(a_raw.get("page", 1)),
                    hizb_number=hizb_number,
                    sajdah_information=sajda_info,
                    source_metadata={
                        "edition": "quran-uthmani",
                        "source": "Tanzil Project v1.1 via AlQuran Cloud",
                        "licence": "CC BY 3.0",
                        "attribution_url": "https://tanzil.net",
                    },
                )
                new_verses.append(verse)
                existing_verses[verse_key] = verse

    if new_verses:
        session.add_all(new_verses)
        session.flush()
        logger.info("Inserted %d new Arabic verses.", len(new_verses))
    else:
        logger.info("All 6,236 Arabic verses already present (idempotent skip).")

    for vk, v in existing_verses.items():
        verse_id_by_key[vk] = v.id
    return verse_id_by_key


def _ingest_translation(
    session: Session,
    client: httpx.Client,
    meta: dict[str, str],
    verse_id_by_key: dict[str, str],
) -> None:
    ext_key = meta["external_key"]
    translation = session.scalar(
        select(QuranTranslation).where(QuranTranslation.external_key == ext_key)
    )
    if translation is None:
        translation = QuranTranslation(
            external_key=ext_key,
            language_code=meta["language_code"],
            translator_name=meta["translator_name"],
            translation_name=meta["translation_name"],
            source=meta["source"],
            licence=meta["licence"],
            direction=meta["direction"],
            edition_metadata={"api_identifier": ext_key, "api_base": ALQURAN_BASE},
        )
        session.add(translation)
        session.flush()

    existing_count = session.scalar(
        select(func.count(VerseTranslation.id)).where(
            VerseTranslation.translation_id == translation.id
        )
    )
    if existing_count == 6236:
        logger.info("Translation %s already complete (6,236 verses).", ext_key)
        return

    data = _fetch_edition(client, ext_key)
    existing_verse_ids = set(
        session.scalars(
            select(VerseTranslation.verse_id).where(
                VerseTranslation.translation_id == translation.id
            )
        ).all()
    )

    to_insert: list[VerseTranslation] = []
    for s_raw in data["surahs"]:
        s_num = int(s_raw["number"])
        for a_raw in s_raw["ayahs"]:
            vk = f"{s_num}:{int(a_raw['numberInSurah'])}"
            vid = verse_id_by_key.get(vk)
            if not vid or vid in existing_verse_ids:
                continue
            to_insert.append(
                VerseTranslation(
                    verse_id=vid,
                    translation_id=translation.id,
                    translated_text=str(a_raw["text"]).strip(),
                )
            )

    if to_insert:
        session.add_all(to_insert)
        session.flush()
    logger.info("Translation %s synced (+%d rows).", ext_key, len(to_insert))


def _ingest_reciter(
    session: Session,
    client: httpx.Client,
    meta: dict[str, str],
    verse_id_by_key: dict[str, str],
) -> None:
    ext_key = meta["external_key"]
    reciter = session.scalar(select(Reciter).where(Reciter.external_key == ext_key))
    if reciter is None:
        reciter = Reciter(
            external_key=ext_key,
            name=meta["name"],
            arabic_name=meta["arabic_name"],
            style=meta["style"],
            language="ar",
            source=meta["source"],
        )
        session.add(reciter)
        session.flush()

    existing_count = session.scalar(
        select(func.count(VerseAudio.id)).where(VerseAudio.reciter_id == reciter.id)
    )
    if existing_count == 6236:
        logger.info("Reciter %s already complete (6,236 audio URLs).", ext_key)
        return

    data = _fetch_edition(client, ext_key)
    existing_verse_ids = set(
        session.scalars(
            select(VerseAudio.verse_id).where(VerseAudio.reciter_id == reciter.id)
        ).all()
    )

    to_insert: list[VerseAudio] = []
    for s_raw in data["surahs"]:
        s_num = int(s_raw["number"])
        for a_raw in s_raw["ayahs"]:
            vk = f"{s_num}:{int(a_raw['numberInSurah'])}"
            vid = verse_id_by_key.get(vk)
            audio_url = str(a_raw.get("audio") or "").strip()
            if not vid or not audio_url or vid in existing_verse_ids:
                continue
            to_insert.append(
                VerseAudio(
                    verse_id=vid,
                    reciter_id=reciter.id,
                    audio_url=audio_url,
                    duration_ms=None,
                    source=meta["source"],
                )
            )

    if to_insert:
        session.add_all(to_insert)
        session.flush()
    logger.info("Reciter %s synced (+%d audio URLs).", ext_key, len(to_insert))


def validate_corpus(session: Session) -> None:
    surah_count = session.scalar(select(func.count(QuranSurah.id))) or 0
    verse_count = session.scalar(select(func.count(QuranVerse.id))) or 0
    if surah_count != 114:
        raise RuntimeError(f"Integrity failed: expected 114 surahs, found {surah_count}")
    if verse_count != 6236:
        raise RuntimeError(f"Integrity failed: expected 6,236 verses, found {verse_count}")

    for t in session.scalars(select(QuranTranslation)).all():
        t_count = session.scalar(
            select(func.count(VerseTranslation.id)).where(VerseTranslation.translation_id == t.id)
        )
        if t_count != 6236:
            raise RuntimeError(
                f"Integrity failed: translation {t.external_key} has {t_count} rows (expected 6236)"
            )

    for r in session.scalars(select(Reciter)).all():
        a_count = session.scalar(
            select(func.count(VerseAudio.id)).where(VerseAudio.reciter_id == r.id)
        )
        if a_count != 6236:
            raise RuntimeError(
                f"Integrity failed: reciter {r.external_key} has {a_count} audio URLs (expected 6236)"
            )

    logger.info(
        "Corpus integrity PASSED: 114 Surahs, 6,236 Ayahs, %d translations, %d reciters.",
        len(TRANSLATION_EDITIONS),
        len(RECITER_EDITIONS),
    )


def main() -> None:
    logger.info("Target database: %s", get_effective_database_url())
    engine = get_engine()
    Base.metadata.create_all(bind=engine)

    with httpx.Client(headers={"User-Agent": "BAYYINAH-Quran-Ingest/1.0"}) as client:
        arabic_data = _fetch_edition(client, "quran-uthmani")
        with session_scope() as session:
            verse_id_by_key = _ingest_arabic_and_surahs(session, arabic_data)
            for t_meta in TRANSLATION_EDITIONS:
                _ingest_translation(session, client, t_meta, verse_id_by_key)
            for r_meta in RECITER_EDITIONS:
                _ingest_reciter(session, client, r_meta, verse_id_by_key)
            validate_corpus(session)


if __name__ == "__main__":
    main()
