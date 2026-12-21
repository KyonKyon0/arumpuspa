# AGENTS.md — Arumpuspa

> Mandatory operational instructions for AI coding agents working in the **Arumpuspa** application repository.

## 1. Source of Truth
Always read and follow the approved product documents before implementing or modifying behavior:
- `docs/03-scope.md` — MVP boundaries (5 Must-Have pillars vs Out of Scope)
- `docs/04-prd.md` — Functional requirements (`FR-01`–`FR-12`) & acceptance criteria
- `docs/05-design.md` — **Soft Garden** design system, WCAG color pairs, Chakra UI v3 + Motion rules
- `docs/06-spec.md` — Architecture, API contracts, Turso schema, deterministic rules, & QA scenarios (`TS-01`–`TS-12`)
- `src/theme.ts` — Verified Chakra UI v3 theme tokens

**Do not invent features outside `04-prd.md` or alter database/API contracts outside `06-spec.md` without explicit developer approval.**

## 2. Locked Tech Stack (Single Vercel Deployment)
- **Frontend (`src/`):** Vite + React + TypeScript + `react-router-dom` + `@tanstack/react-query`
- **UI & Animation:** **Chakra UI v3** (`@chakra-ui/react`) + **Motion** (`motion/react`) + **Lucide React** (`lucide-react`)
  - **DO NOT** install or mix **Tailwind CSS**.
  - **DO NOT** build custom primitive components (buttons, modals, progress rings, tabs, alerts, inputs) when Chakra UI v3 provides them.
  - **DO NOT** use emojis as UI icons; use Lucide React SVG icons (`strokeWidth={1.75}`).
- **Backend (`server/` + `api/index.ts`):** Hono + TypeScript + `@hono/vercel` + `@hono/zod-validator` + `zod`
  - Unified Vercel project: `/api/*` routed to Hono serverless function (`api/index.ts`); all SPA routes rewritten to `/index.html`.
- **Database (`server/db/`):** **Turso** (`@libsql/client`) + **Drizzle ORM** (`drizzle-orm/libsql`)
- **LLM / AI Agent (`server/agent/`):** **Groq API** (`groq-sdk`) — 3-stage multi-model routing configured via `.env`:
  - `GROQ_MODEL_TRIAGE` (default `llama-3.1-8b-instant`)
  - `GROQ_MODEL_ORCHESTRATOR` (default `llama-3.3-70b-versatile`)
  - `GROQ_MODEL_FALLBACK` (default `openai/gpt-oss-120b` — set `parallel_tool_calls: false` on fallback)
  - `GROQ_MODEL_COMPOSER` (default `llama-3.1-8b-instant`)
- **CDN & PDF Storage (`server/services/imagekit.ts`):** **ImageKit.io** (`@imagekit/nodejs`) via `client.files.upload({ file: await toFile(buffer, fileName), fileName })`
- **Email Delivery (`server/services/mailer.ts`):** **Resend** (`resend`) with PDF `Buffer` attachment + ImageKit URL link

## 3. Critical Architectural & Safety Rules
1. **Strict File Modularity (`< 500` lines/file):**
   - Split growing files into clean helpers or subcomponents. One file = one clear responsibility.
   - Keep strict layer separation: `src/` (UI) · `server/routes/` (HTTP) · `server/domain/` (pure deterministic math) · `server/agent/` (Groq orchestration) · `server/services/` (DB tx, PDF, ImageKit, Resend) · `shared/` (shared Zod schemas/types).
2. **Deterministic Math Only (Zero LLM Math):**
   - **NEVER** trust LLM output for prices, HPP, profit, margin %, wrapping sheets, ribbon meters, or production slot availability.
   - Compute everything deterministically in `server/domain/`:
     - Wrapping paper (15% waste buffer, ceil to `0.5 lembar`): Mini `1.5`, Medium `2.5`, Large `3.5`.
     - Ribbon: Mini `0.8m`, Medium `1.2m`, Large `1.8m`.
     - Service fee (`20000`/`25000`/`30000`): split `30%` material cost (into HPP) / `70%` craft labor.
     - Fixed overhead: `Rp2.500 / order` (into HPP).
     - `CUSTOM_ITEM`: min `2` flowers/items; bundle packs use `stems_per_pack`.
     - Round fractional `REAL` stock values explicitly (`Math.round(v * 100) / 100`).
3. **Human-in-the-Loop (HITL) Hard Gates:**
   - **NEVER** deduct stock, lock slots, write `ledger_entries`, or send Nota emails before explicit seller approval (`POST /api/orders/:id/approve`).
   - Enforce `Non-Catalog Lock` in BOTH UI (disabled button) AND backend (`409 Conflict` if any `is_non_catalog = 1` item lacks price & `craft_minutes`).
   - Wrap post-approval mutations in `await db.transaction(async (tx) => { ... })`.
   - Isolate external calls: if ImageKit upload fails, fallback to server PDF stream endpoint; if Resend email fails, keep order `CONFIRMED` and set `email_status = 'FAILED'` (enable Retry button).
4. **Strict Multi-Tenant Isolation (`store_id`):**
   - Every protected route must extract `storeId` from the verified JWT session—**NEVER** from request body/query.
   - Scope every Turso query with `eq(table.storeId, session.storeId)`. Return `404` for cross-tenant IDs.
5. **WCAG Soft Garden Color Rules:**
   - **NEVER** place white text (`#FFFFFF`) on `#8EA66B` (Sage Leaf) or `#D8A2A2` (Dusty Rose) — contrast fails WCAG.
   - Always use `#1E241B` (Botanical Ink), `#4A5A35` (Deep Sage), `#8E5252` (Deep Rose), or `#7D5A1F` (Warm Ochre) as paired ink.
   - Always wrap app root in `<MotionConfig reducedMotion="user">`. Animate only `transform` and `opacity`.
   - Every status badge must include both an **icon and text label** (never color alone).
6. **Git & Secret Safety:**
   - **NEVER** execute `git push` automatically without explicit human confirmation.
   - **NEVER** commit `.env` files, API keys, Turso tokens, or real personal customer data (100% synthetic data only).
   - Never log secret values or `password_hash`.
   - Maintain a clean `README.md` documenting dependencies, licenses, setup, demo credentials, and AI tool declarations.

## 4. Verification Before Finishing Any Task
- Run TypeScript check (`npx tsc --noEmit`) and production build (`npm run build`).
- Verify changed UI flows remain responsive (`375px`, `768px`, `1024px`, `1440px`) without horizontal overflow.
- Cross-check affected acceptance scenarios (`TS-01`–`TS-12`) in `06-spec.md`.
- Complete the post-task documentation & ownership update in Section 5 below before declaring the task done.

## 5. Documentation, ADRs & Ownership (Mandatory After Every Task)
After completing **every** task, read and follow `.agents/skills/documentation-and-adrs/SKILL.md` so all docs stay accurate, traceable, and clearly attributed to its owner (`Hakim`–`Ridho` per `tasks/plan.md` — add name/Git handle when known):

1. **Always record who owns the work (`Owner`):**
   - Every task update, changelog entry, and ADR **MUST** explicitly state who completed/owns that part (`Hakim`, `Hana`, `Oscar`, or `Ridho`, plus Task ID e.g. `P1-Oscar-2`). Never leave ownership anonymous or blank.
2. **Task Board (`tasks/todo.md`):**
   - Mark the completed task `[x]` and note the `Owner`, date (`YYYY-MM-DD`), and brief verification evidence (command/test/screen check run).
3. **Append-Only Changelog (`docs/CHANGELOG.md`):**
   - Append a dated entry (create `docs/CHANGELOG.md` on first completed task; **never** rewrite or collapse earlier entries) recording:
     - `Date` · `Task ID` · `Owner (Hakim–Ridho)`
     - Category (`Added` / `Changed` / `Fixed` / `Docs`)
     - Brief *what* + *why*, and files/endpoints/UI routes affected.
4. **Architecture Decision Records (`docs/decisions/ADR-XXX-<slug>.md`):**
   - Write a new ADR (sequential numbering, never delete old ADRs; mark replaced ones `Superseded by ADR-XXX`) whenever a task changes architecture, dependencies, DB schema, auth strategy, API contracts, or any hard-to-reverse choice.
   - Include: `Status`, `Date`, `Owner`, `Context`, `Decision`, `Alternatives Considered`, and `Consequences`.
5. **Inline, API, & Drift Rules:**
   - Comment *why* and known gotchas inline (not *what* the code already says); add brief JSDoc with parameter/return details for public APIs, `shared/` helpers, and `server/domain/` functions.
   - Remove dead/commented-out code instead of leaving it behind.
   - If code changes make an existing doc (`06-spec.md`, `README.md`, `tasks/plan.md`, etc.) outdated, update the doc and **append** a dated changelog entry explaining why.
   - Never assume a doc is up to date without checking git history; if commit order cannot be determined (untracked, renamed, shallow boundary), report `"can't tell"`.
   - Do not fabricate facts, benchmarks, or test results in documentation.
