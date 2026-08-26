# Course-Grounded Study Assistant

An AI study platform that answers student questions **only** from teacher-approved course
materials, and declines when the approved materials do not cover the question.

Built for CSE 346 — Information System Design and Software Engineering Lab, Southeast University.

## Status

Phase 1 (foundation) is complete: authentication, role-based access, database schema and
migrations, and the React shell. The database schema has **not yet been run against a live
PostgreSQL instance** — see Prerequisites.

Phases 2–5 (material upload and approval, grounded Q&A, Lecture Connection Finder, dashboards)
are not yet implemented.

## Prerequisites

- **Node.js 20+** (developed on 24.19)
- **Docker Desktop** — required. The database image is `pgvector/pgvector:pg16`; the app needs the
  `pgvector` extension, so a plain PostgreSQL install will not work without adding it manually.

## Setup

```bash
cp .env.example .env
```

Edit `.env` and set `JWT_SECRET` to a long random string. Then:

```bash
docker compose up -d
```

```bash
cd server && npm install && npm run migrate && npm run seed
```

```bash
cd web && npm install
```

## Running

Two terminals:

```bash
cd server && npm run dev
```

```bash
cd web && npm run dev
```

The API listens on `http://localhost:4000`, the app on `http://localhost:5173`. Vite proxies
`/api` to the API, so the frontend needs no base-URL configuration.

Seeded accounts (password `password123` for both):

| Role    | Email                |
| ------- | -------------------- |
| Teacher | teacher@seu.edu.bd   |
| Student | student@seu.edu.bd   |

## Layout

```
server/
  migrations/        Numbered SQL, applied in order and tracked in schema_migrations
  src/config.ts      Environment loading and validation
  src/db/            Connection pool, migration runner, seed script
  src/middleware/    JWT verification and role guards
  src/routes/        HTTP routes
web/
  src/lib/           API client, auth context and provider
  src/components/    Layout, ProtectedRoute
  src/pages/         Login, Register, dashboards
```

## Design notes

**`materials.approval_status` is the content lock.** It is the only thing separating an uploaded
file from one the AI may answer from. Every retrieval query must filter on it in SQL, through a
single shared helper — never re-implemented per route.

**The auth context object lives in `web/src/lib/authContext.ts`, apart from the provider.** This is
deliberate: calling `createContext()` in the same module as `AuthProvider` means any edit to a
dependency such as `api.ts` mints a fresh context during hot reload, and mounted consumers throw
"useAuth must be used inside an AuthProvider". Keep the context in a module with no runtime imports.

**Embeddings will be `multilingual-e5-small` (384 dimensions), run locally.** Two things matter when
Phase 2 lands: E5 requires `"passage: "` and `"query: "` prefixes on its inputs, and its cosine
similarities are compressed — unrelated text commonly scores 0.7–0.8. The
`DECLINE_SIMILARITY_THRESHOLD` of `0.35` in `.env.example` is a placeholder and **must be
recalibrated against real course material**, or the system will never decline and the content lock
will be inert while appearing to work.
