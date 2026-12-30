"""Module boundaries reserved for Phase 02+ domain implementations.

Each submodule will house its own router, service, repository, and schemas:
- quran: 114 Surahs, 6,236 Ayahs, translations, audio, word-level morphology.
- hadith: Collections, Arabic matn, translations, isnad chains, scholarly gradings.
- tafseer: Classical and contemporary works with edition & scholar attribution.
- ai_research: Source-grounded RAG, pgvector semantic search, citation validation.
- hadith_auth: Isnad extraction, narrator resolution, Jarh wa Ta'dil, human review.
"""

PLANNED_MODULES: dict[str, str] = {
    "quran": "planned",
    "hadith": "planned",
    "tafseer": "planned",
    "ai_research": "planned",
    "hadith_auth": "planned",
}
