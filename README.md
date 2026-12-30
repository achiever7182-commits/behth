# Islamic AI — Foundation Architecture (Phase 01)

A serious, scalable, multilingual Islamic knowledge and research platform built as an independently maintainable monorepo.

> **Phase 01 Scope Notice:** This repository establishes the complete technical foundation (design system, application shell, multilingual RTL/LTR i18n, Supabase Auth & PostgreSQL schema with RLS, FastAPI modular backend, and automated verification). Future modules (Quran corpus, Hadith collections, Tafseer works, AI RAG research, Hadith authentication lab) have reserved architectural boundaries and thoughtfully designed placeholder states—**no fabricated or unverified religious text is included.**

---

## Monorepo Structure

```text
islamic-ai/
├── apps/
│   ├── web/                  # Next.js (App Router, strict TypeScript, Tailwind CSS, shadcn-style UI)
│   │   ├── app/              # Routes: /, /quran, /hadith, /tafseer, /ai-research, /hadith-checker, /library, /login, /signup, /account
│   │   ├── components/       # Layout shell, UI primitives, common components, auth forms, providers
│   │   ├── lib/              # i18n dictionaries (en, ar, ur, hi), Supabase SSR clients, API client, utilities
│   │   └── middleware.ts     # Supabase session refresh middleware
│   └── api/                  # FastAPI modular backend (Python, Pydantic v2, SQLAlchemy 2, Alembic)
│       ├── app/
│       │   ├── core/         # Config, logging, database engine, structured errors, rate limiting
│       │   ├── models/       # SQLAlchemy ORM models
│       │   ├── schemas/      # Pydantic response schemas
│       │   └── modules/      # System router + reserved boundaries for Phase 02+ modules
│       ├── alembic/          # Alembic migrations matching Supabase SQL
│       └── tests/            # pytest API test suite
├── packages/
│   ├── shared-types/         # Shared TypeScript domain & API contract types
│   └── ui/                   # Shared design tokens
├── database/
│   ├── migrations/           # Supabase PostgreSQL DDL + RLS policies (0001_initial_schema.sql)
│   └── seeds/                # Reserved for verified Phase 02+ source registry seeds
├── docs/
│   ├── architecture/overview.md
│   ├── database/schema.md
│   └── development/setup.md
├── .env.example
├── .gitignore
└── README.md
```

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS 3, Lucide icons, Supabase SSR
- **Backend:** Python, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, psycopg 3, Ruff, pytest
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), `pgvector` extension preparation
- **Languages Supported:** English (`en`, LTR), Arabic (`ar`, RTL — Amiri), Urdu (`ur`, RTL — Noto Nastaliq Urdu), Hindi (`hi`, LTR — Noto Sans Devanagari)

---

## Environment Variables

Copy `.env.example` into:
- `.env` (at repo root, read by FastAPI)
- `apps/web/.env.local` (read by Next.js)

### Required for Frontend Auth
| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public URL of the web app (`http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | FastAPI base URL (`http://localhost:8000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/publishable key (safe for client) |
| `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH` | Set to `true` only after configuring Google OAuth in Supabase |

### Required for Backend & Migrations
| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql+psycopg://...`) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-side only.** Never expose to frontend |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `RATE_LIMIT_REQUESTS_PER_MINUTE` | Basic sliding-window request limit (default: `60`) |

---

## Running Locally

### 1. Start the Backend (FastAPI)

```powershell
python -m venv apps\api\.venv
apps\api\.venv\Scripts\python -m pip install -r apps\api\requirements.txt
cd apps\api
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

Endpoints:
- `GET http://localhost:8000/health`
- `GET http://localhost:8000/api/v1/status`
- `GET http://localhost:8000/api/v1/config`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### 2. Start the Frontend (Next.js)

```powershell
npm install
npm run dev:web
```

Open `http://localhost:3000`.

---

## Database Setup & Migrations

Apply `database/migrations/0001_initial_schema.sql` directly in the **Supabase SQL Editor** (recommended for Supabase Cloud, as it also installs the `auth.users` provisioning trigger and Row Level Security policies).

Alternatively, with `DATABASE_URL` set, run Alembic from `apps/api`:

```powershell
cd apps\api
.\.venv\Scripts\alembic upgrade head
```

---

## Quality Checks & Tests

```powershell
# Frontend typecheck, lint & production build
npm run typecheck:web
npm run lint:web
npm run build:web

# Backend lint & tests
cd apps\api
.\.venv\Scripts\ruff check app tests
.\.venv\Scripts\pytest
```
