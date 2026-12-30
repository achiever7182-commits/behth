import re

from app.schemas.video import VerificationLevel

# Terms that disqualify a video from Islamic educational discovery
DISQUALIFYING_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(tiktok|prank|roast|reaction\s+drama|parody|remix|dj\s+mix|trap\s+beat)\b", re.I),
    re.compile(r"\b(gambling|casino|betting|crypto\s+giveaway|forex\s+signal)\b", re.I),
    re.compile(r"\b(hate\s+speech|isis|isil|al-qaeda|terrorism\s+recruitment)\b", re.I),
    re.compile(r"\b(18\+|nsfw|onlyfans|dating\s+app)\b", re.I),
)

# Multilingual Islamic educational context terms (English, Arabic, Urdu, transliterated)
ISLAMIC_CONTEXT_TERMS: tuple[str, ...] = (
    "islam",
    "islamic",
    "quran",
    "qur'an",
    "recitation",
    "tilawat",
    "tilawah",
    "tajweed",
    "tafseer",
    "tafsir",
    "hadith",
    "hadeeth",
    "sunnah",
    "seerah",
    "sirah",
    "prophet",
    "muhammad",
    "allah",
    "surah",
    "ayah",
    "arabic",
    "fiqh",
    "aqeedah",
    "dua",
    "dhikr",
    "khutbah",
    "lecture",
    "bayan",
    "bukhari",
    "muslim",
    "ramadan",
    "salah",
    "namaz",
    "zakat",
    "hajj",
    "ummah",
    "muslim kids",
    # Arabic
    "قرآن",
    "القرآن",
    "تلاوة",
    "تجويد",
    "تفسير",
    "حديث",
    "الحديث",
    "سيرة",
    "السيرة",
    "إسلام",
    "الإسلام",
    "سورة",
    "محاضرة",
    "دروس",
    "عربي",
    "العربية",
    # Urdu
    "تلاوت",
    "بیان",
    "درس",
    "سیرت",
    "احادیث",
    "اسلام",
)

CATEGORY_QUERY_MAP: dict[str, str] = {
    "Quran": "Quran study lesson surah",
    "Recitation": "Quran recitation tilawat tajweed",
    "Tafseer": "Quran tafseer exegesis lecture",
    "Hadith": "Hadith Sahih Bukhari Muslim explanation",
    "Seerah": "Seerah Prophet Muhammad biography",
    "Islamic History": "Islamic history civilization scholars",
    "Lectures": "Islamic educational lecture reminder",
    "Arabic Learning": "Learn Quranic Arabic language lesson",
    "Kids Islamic Learning": "Islamic stories kids learning Quran",
}

CATEGORY_DESCRIPTIONS: dict[str, str] = {
    "Quran": "Quranic studies, memorization guidance, and thematic reflections.",
    "Recitation": "Tilawah and Tajweed recitations by recognized Qaris.",
    "Tafseer": "Classical and contemporary Quranic commentary and verse-by-verse lessons.",
    "Hadith": "Hadith sciences, Sahih collections, and narrator studies.",
    "Seerah": "Life and prophetic biography of Muhammad (peace be upon him).",
    "Islamic History": "History of the Companions, Islamic civilization, and classical scholars.",
    "Lectures": "Educational talks, khutbahs, and scholarly seminars.",
    "Arabic Learning": "Classical and Quranic Arabic grammar, vocabulary, and reading.",
    "Kids Islamic Learning": "Age-appropriate Islamic stories, manners, and Quranic basics.",
}


def build_islamic_search_query(user_query: str, category: str | None) -> str:
    """Enrich broad queries with category/Islamic educational context without altering Arabic/Urdu scripts."""
    q = user_query.strip()
    cat_hint = CATEGORY_QUERY_MAP.get(category or "", "")

    if not q:
        return cat_hint or "Islamic educational Quran Hadith lecture"

    lowered = q.lower()
    has_islamic_term = any(term in lowered for term in ISLAMIC_CONTEXT_TERMS)
    if category and category in CATEGORY_QUERY_MAP:
        return f"{q} {category}" if has_islamic_term else f"{q} {cat_hint}"
    if has_islamic_term:
        return q
    return f"{q} Islamic educational"


def evaluate_video_eligibility(title: str, description: str, channel_title: str) -> tuple[bool, str]:
    """Check metadata for disqualifying content; never claims scholarly authenticity."""
    combined = f"{title}\n{description}\n{channel_title}"
    for pattern in DISQUALIFYING_PATTERNS:
        if pattern.search(combined):
            return False, "Excluded by content safety metadata filter."
    return True, "Metadata passed basic educational eligibility check."


def build_safety_note(verification_status: VerificationLevel) -> str:
    if verification_status == "approved_channel":
        return "From an admin-approved educational channel. Always verify religious rulings with qualified scholars."
    if verification_status == "approved_video":
        return "Individually approved by platform moderators. Not a substitute for formal scholarly verification."
    return (
        "Unverified channel: matched Islamic educational metadata only. "
        "Not scholar-verified or endorsed as guaranteed authentic."
    )
