# Local Development Setup

1. Ensure Node.js 20+, Python 3.11+, and Git are installed.
2. Copy `.env.example` to `.env` (for FastAPI) and `apps/web/.env.local` (for Next.js).
3. Create a Supabase project, run `database/migrations/0001_initial_schema.sql` in the SQL Editor, and paste your project URL and anon key into both env files.
4. Start the backend (`apps/api`) on port `8000` and frontend (`apps/web`) on port `3000`.
5. Verify `http://localhost:8000/health` returns `{"status": "ok", ...}` and the homepage displays the **API Connected** badge.
