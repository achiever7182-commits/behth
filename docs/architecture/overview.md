# Architecture Overview — Phase 01

## Guiding Principles

1. **Source Integrity First:** No unverified Quranic verses, Hadith texts, or fabricated citations are seeded or rendered.
2. **Independent Maintainability:** `apps/web` (Next.js) and `apps/api` (FastAPI) share contracts through `packages/shared-types` and OpenAPI without tight runtime coupling.
3. **Security by Default:** Strict Supabase RLS on user-owned tables, zero service-role key exposure to the browser, validated environment configuration, structured JSON error responses, and rate-limiting middleware.
4. **Multilingual & RTL Native:** Locale dictionaries (`en`, `ar`, `ur`, `hi`), automatic document `dir` switching, dedicated script fonts (Amiri, Noto Nastaliq Urdu, Noto Sans Devanagari), and `Intl` date/number localization.

## Future Module Boundaries (Phase 02+)

- `apps/api/app/modules/quran` — 114 Surahs, 6,236 Ayahs, translations, audio, word-level morphology.
- `apps/api/app/modules/hadith` — Major collections, Arabic matn, translations, isnad chains, scholarly gradings.
- `apps/api/app/modules/tafseer` — Classical and contemporary works with edition & author provenance.
- `apps/api/app/modules/ai_research` — `pgvector` semantic search, citation-validated RAG.
- `apps/api/app/modules/hadith_auth` — Isnad extraction, narrator resolution, Jarh wa Ta'dil, human scholar review.
