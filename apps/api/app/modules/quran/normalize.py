import re
import unicodedata

# Arabic diacritics (tashkeel), Quranic annotation marks, and tatweel
_ARABIC_MARKS_RE = re.compile(
    r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7-\u06E8\u06EA-\u06ED\u0640]"
)
_MULTISPACE_RE = re.compile(r"\s+")


def normalize_arabic_for_search(text: str) -> str:
    """Produce a search-only normalized form of Arabic text.

    IMPORTANT: Never call this to overwrite stored `arabic_text`.
    Original Quranic Uthmani text MUST remain verbatim and immutable.
    """
    normalized = unicodedata.normalize("NFKC", text)
    normalized = _ARABIC_MARKS_RE.sub("", normalized)
    # Normalize Alef variants (أ إ آ ٱ) -> ا
    normalized = re.sub(r"[إأآٱ]", "ا", normalized)
    # Normalize Alef Maqsura (ى) and Farsi Yeh (ی) -> ي
    normalized = re.sub(r"[ىی]", "ي", normalized)
    # Normalize Teh Marbuta (ة) -> ه for forgiving search
    normalized = normalized.replace("ة", "ه")
    # Normalize Waw/Ya with hamza
    normalized = normalized.replace("ؤ", "و").replace("ئ", "ي")
    # Strip punctuation for clean token matching
    normalized = re.sub(r"[^\w\s]", " ", normalized)
    return _MULTISPACE_RE.sub(" ", normalized).strip().lower()


def parse_verse_reference(query: str) -> tuple[int, int] | None:
    """Parse verse references such as '2:255', '18:10', or '112 1'."""
    match = re.fullmatch(r"\s*(\d{1,3})\s*[:./\s]\s*(\d{1,3})\s*", query)
    if not match:
        return None
    surah = int(match.group(1))
    ayah = int(match.group(2))
    if 1 <= surah <= 114 and 1 <= ayah <= 286:
        return surah, ayah
    return None
