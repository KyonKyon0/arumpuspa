# Changelog — Arumpuspa

> Append-only record of completed tasks. Never rewrite or delete earlier entries.

## 2026-12-22

### [Added] P0-D3-1, P0-D3-2, P0-D3-3 (partial) — Backend Core, Shared Contracts & Turso Schema
- **Owner:** Oscar (`D3` — Backend Core, Turso DB, Deterministic Domain & DevOps)
- **What & Why:** Established the single-repo Hono backend foundation on Vercel, shared Zod API contracts + deterministic domain constants (`shared/`), and the 10-table Drizzle ORM schema mirroring `schema.sql` so frontend, AI agent, and backend tracks share one typed contract without blocking each other.
- **Files added/changed:**
  - Configs: `.env.example`, `vercel.json`, `drizzle.config.ts`, `package.json` (backend deps & scripts; zero Tailwind CSS; `@hono/vercel` pinned to `^1.0.1` as `1.0.2` does not exist on npm), `tsconfig.json` (includes `src`, `api`, `server`, `shared`).
  - Shared contracts: `shared/constants.ts`, `shared/schemas.ts`, `shared/index.ts`.
  - Server entry & env: `api/index.ts`, `server/env.ts`, `server/app.ts` (`GET /api/health`), `server/dev.ts`.
  - Database layer: `server/db/schema.sql`, `server/db/schema.ts`, `server/db/client.ts`.
- **Pending:** Apply `server/db/schema.sql` / `npm run db:push` to Turso dev DB once `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are configured in local `.env`.
- **ADR:** [ADR-001-single-repo-backend-foundation.md](./decisions/ADR-001-single-repo-backend-foundation.md)
