# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TMS-Web (VrindoLink) — a Tyre Management System web platform for mining/fleet operations: tyre lifecycle (registration, mounting, inspection, repair, scrap), equipment tracking, production KPIs, budgets, and multi-company/multi-site isolation with role-based access control.

## Commands

- `npm run dev` — start the app (tsx runs `server.ts`, which wires Vite in middleware mode; single process serves both API and frontend on port 3000)
- `npm run build` — Vite builds the client, then esbuild bundles `server.ts` into `dist/server.cjs`
- `npm start` — run the production build (`node dist/server.cjs`)
- `npm run lint` — typecheck only (`tsc --noEmit`); there is no separate test suite or linter config in this repo

There is no test runner configured — verify changes by running `npm run dev` and exercising the UI/API directly.

## Environment

Copy `.env.example` and fill in real values (server reads via `dotenv`, never commit `.env*` except `.env.example`):
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` — Hostinger/Niagahoster MySQL. The app **runs without a DB**: if MySQL is unreachable, all `/api/data/:key` and related endpoints fall back to `success:false, fallback:true` and the client seamlessly falls back to `localStorage`.
- `EMAIL_HOST`/`EMAIL_PORT`/`EMAIL_USER`/`EMAIL_PASS` — SMTP for operator invite emails.
- `GEMINI_API_KEY` — used by `@google/genai` (server-side only).
- `JWT_SECRET` — signs session JWTs; falls back to a hardcoded dev secret if unset.

## Architecture

This is a single-page React 19 app (`src/App.tsx` as the state/orchestration root) backed by one Express server (`server.ts`, ~2500 lines) that doubles as the Vite dev middleware host and the production static/API server. There is no separate backend project or monorepo split.

### Data flow: dual-write local-first sync

`src/App.tsx` is the single source of truth for all in-memory app state (companies, users, equipment, tyres, mountings, inspections, repairs, scrap analyses, budgets, work orders, etc. — one `useState` array per entity). Every mutation goes through a handler (`handleAddX`/`handleUpdateX`) that:
1. Updates React state immediately (optimistic UI).
2. Calls `saveAllToDB(key, data)`, which writes to `localStorage` synchronously (via the `Database` class in `src/data/initialData.ts`) **and** fires a background `POST /api/data/:key` to MySQL.
3. If offline or the POST fails, the key is queued in `unsyncedKeys` (persisted to `localStorage`) and retried automatically when the `online` event fires, or manually via a bulk-sync action.
4. Nearly every mutation also appends an `AuditLog` entry via `commitAuditTrail(action, targetType, targetId, {old, next})`.

On load, `App.tsx` fetches `/api/db-status` to detect MySQL connectivity, then for each entity key tries the MySQL endpoint first and falls back to the local cache (seeding MySQL from the cache if it was empty). This means: **when adding a new persisted entity type, you must update it in three places** — the `useState` + `syncKeys` array in `App.tsx`, the `TABLE_MAPPING` entry (with `mapToDb`/`mapFromDb`) in `server.ts`, and the type in `src/types.ts`.

### Server (`server.ts`)

Single file containing everything server-side:
- **Auth**: hand-rolled JWT (HMAC-SHA256, no external JWT lib) via `signJwt`/`verifyJwt`; token read from cookie, `Authorization: Bearer`, or custom headers. `verifyTokenMiddleware` gates all `/api/*` routes except a public allowlist (`/api/auth/login`, `/api/db-status`, etc.) and contains inline privilege-escalation checks for `POST /api/data/users` (e.g. `site_admin` cannot create `company_admin`, nobody but an existing `super_admin` can touch another `super_admin` record).
- **Generic entity persistence**: `GET/POST /api/data/:key` is a catch-all — it looks up `key` in `TABLE_MAPPING` to read/write a proper relational MySQL table, auto-migrating any legacy JSON blob found in the generic `tms_store` key/value table. Keys with no `TABLE_MAPPING` entry fall back to `tms_store` directly. Responses are cached in-memory (`apiCacheStore`) with different TTLs for static vs. dynamic keys.
- **Concurrency**: `acquireLock`/`writeLocks` serializes concurrent writes to the same key to avoid races on the JSON blob / relational sync.
- **MySQL lifecycle**: connection pool is lazily created (`getDbPool`) and schema (`CREATE TABLE IF NOT EXISTS ...`) is applied idempotently on first use — no separate migration tool/folder.
- **Other routes**: `/api/auth/*` (login, operator invite/register, setup-password token flow, resend-invite — emails via `nodemailer`), `/api/admin/db-stats` & `/api/admin/db-cleanup` (super_admin only), `/api/logo` (custom company logo upload/serve), `/api/proxy-upload` (base64 image uploads written to disk, see `extractAndSaveBase64Images` — large payloads/photos are stripped out of JSON blobs and stored under `/uploads` instead of inline), `/api/notes` (flat-file JSON doc storage).

### Frontend (`src/`)

- `src/App.tsx` owns all state and business logic (handlers), and passes data + callbacks down as props — there is no Redux/Zustand/Context store.
- `src/components/*.tsx` — one component per feature tab (see `TabID` union in `src/components/Sidebar.tsx` for the full tab list). Feature components are lazy-loaded (`React.lazy`) from `App.tsx`.
- `src/types.ts` — canonical TypeScript interfaces for every entity; treat as the schema reference (mirrors the MySQL tables defined in `server.ts`).
- `src/data/initialData.ts` — seed/fallback data plus the `Database` class (thin `localStorage` wrapper with quota-exceeded pruning for log-heavy tables).
- Multi-company isolation: every record carries `company_id`/`site_id`; `selectedSiteId` in `App.tsx` (and the `'all'` sentinel) scopes what each screen shows, combined with `Role` (`super_admin` | `company_admin` | `site_admin` | `site_user`) for permission checks in components.
- Soft-delete: archivable entities carry `is_archived`; use `handleArchiveRecord`/`handleRestoreRecord` in `App.tsx` rather than removing records outright — filtered `visibleX` arrays are what most components should consume.
- Tyre serial-number capture (`src/components/TyreManagement.tsx`) supports QR scanning (`html5-qrcode`) and OCR-assisted serial entry via `@google/genai` (Gemini) called from the client.

### Path alias

`@/*` maps to the project root (configured in both `tsconfig.json` and `vite.config.ts`), not to `src/`.
