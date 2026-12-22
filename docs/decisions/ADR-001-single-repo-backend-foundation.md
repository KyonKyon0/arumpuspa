# ADR-001: Single-Repo Hono + Drizzle/Turso + Shared Zod Backend Foundation

## Status
Accepted

## Date
2026-12-22

## Owner
Oscar (`D3` — Backend Core, Turso DB, Deterministic Domain & DevOps)

## Context
Arumpuspa targets a 16-day sprint to Code Freeze (6 Jan 2027) with 4 developers working in parallel (`Hakim`, `Hana`, `Oscar`, `Ridho`). The frontend (`src/`) already uses Vite + React + Chakra UI v3 + TypeScript + `zod`. We need a backend entry, database layer, and shared request/response contracts that deploy as a single Vercel project without monorepo tooling overhead.

## Decision
1. **Single-repo layout** (`api/index.ts` → `server/app.ts` via `@hono/vercel`, `/api/*` rewritten in `vercel.json`, Vite proxy in dev).
2. **Shared Zod contracts in `shared/`** (`constants.ts`, `schemas.ts`, `index.ts`) aligned with `docs/06-spec.md` §9 and `src/api/types.ts`.
3. **Turso (libSQL) + Drizzle ORM** (`server/db/schema.ts`, `server/db/client.ts`), keeping `server/db/schema.sql` as the SQL DDL mirror.
4. **Lazy env & DB initialization** (`server/env.ts`, `server/db/client.ts`) so `GET /api/health` and pure unit tests never crash at module import time when optional keys are absent.
5. **Pin `@hono/vercel` to `^1.0.1`** (latest published version on npm).

## Alternatives Considered

### Separate monorepo packages (`apps/web`, `apps/api`)
- Pros: Strict package boundary enforcement.
- Cons: Adds workspace tooling, extra build config, and dual Vercel deployment complexity within a 16-day schedule.
- Rejected: Single repo keeps deployment and local dev simpler per `AGENTS.md` and `SETUP.md`.

### Fail-fast env validation at import time
- Pros: Catches missing env vars immediately on boot.
- Cons: Breaks isolated unit tests and `/api/health` diagnostics when third-party keys aren't configured locally.
- Rejected in favor of lazy Zod parsing in `getEnv()`.

## Consequences
- Frontend and backend share one `npx tsc --noEmit` check and one Vercel deployment.
- `GET /api/health` returns `{ ok: true, db: "unconfigured" }` until `TURSO_DATABASE_URL` is provided in `.env`, then switches to `"ok"` once Turso responds to `SELECT 1`.
- Team must supply local `.env` credentials before executing `db:push` or `schema.sql` against Turso dev.
