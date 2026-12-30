# Database Schema — Phase 01 & Phase 02

## Migrations

- `database/migrations/0001_initial_schema.sql` — Phase 01 foundation (`profiles`, `user_preferences`, `user_bookmarks`, `user_reading_progress`, `source_registry`)
- `database/migrations/0002_quran_explorer.sql` — Phase 02 Quran Explorer tables, full-text search GIN indexes, and RLS policies
- Matching Alembic revisions: `apps/api/alembic/versions/0001_initial_schema.py`, `0002_quran_explorer.py`

## Phase 02 Quran Tables

| Table | Rows (Verified) | Purpose |
| --- | --- | --- |
| `public.quran_surahs` | 114 | Canonical Surah metadata, Arabic name, transliteration, meaning, Ayah count, revelation type |
| `public.quran_verses` | 6,236 | Immutable verbatim Uthmani `arabic_text` + separate `arabic_search_text` column for normalized search |
| `public.translations` | 6 | Registered editions: `en.sahih`, `en.pickthall`, `ur.jalandhry`, `ur.maududi`, `hi.hindi`, `hi.farooq` |
| `public.verse_translations` | 37,416 | Per-verse translations stored separately from original Arabic |
| `public.reciters` | 3 | `ar.alafasy`, `ar.husary`, `ar.abdurrahmaansudais` |
| `public.verse_audio` | 18,708 | Verified HTTPS verse-by-verse MP3 audio URLs |
| `public.user_verse_notes` | Per-user | Private verse notes protected by strict RLS (`auth.uid() = user_id`) |

## Attribution & Licences

- **Arabic Uthmani text (`quran-uthmani`):** Tanzil Project v1.1 via AlQuran Cloud — **CC BY 3.0** (`https://tanzil.net`). Text is stored verbatim and never modified.
- **Translations:** Sourced via AlQuran Cloud / Tanzil with edition, translator, and licence metadata tracked per row in `public.translations`.
- **Audio:** Islamic Network CDN / AlQuran Cloud verse-by-verse MP3 streams.
