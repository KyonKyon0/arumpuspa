# Task Checklist — Arumpuspa (Agile Parallel Board, 4 Orang × 8 Phase)

> Sumber rencana induk: [tasks/plan.md](./plan.md).  
> Status legend: `[ ]` Backlog/Ready · `[/]` In Progress (WIP max 2/orang) · `[x]` Done (memenuhi Global DoD + Individual DoD).  
> **No-Wait Protocol:** Gunakan `VITE_USE_MOCKS=true` (D1/D2) & `server/stubs/mockDeps.ts` (D4) sampai endpoint/service nyata ter-merge pada Checkpoint masing-masing phase.

---

## Phase 0 — Sprint Zero: Fondasi Repo, Kontrak API & Env (22 Des 2026)
**Skills Phase:** `planning-and-task-breakdown`, `api-and-interface-design`, `design-taste-frontend`, `code-review-and-quality`

### D1 — Frontend Core, Design System & Shell
- [x] **P0-D1-1:** Configure `index.html` (Google Fonts `Lora`, `Plus Jakarta Sans`, `JetBrains Mono` + viewport meta) & move `theme.ts` to `src/theme.ts`.
  - **Acceptance criteria:** Fonts loaded without layout shift; `system` token Soft Garden exported cleanly; no Tailwind CSS installed.
  - **Verification:** `npm run build` succeeds; inspect fonts in browser devtools.
  - **Dependencies:** None (start immediately; coordinate `package.json` with D3).
  - **Files:** `index.html`, `src/theme.ts`, `src/main.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`
- [x] **P0-D1-2:** Build typed same-origin API client (`src/api/client.ts`) with `VITE_USE_MOCKS` toggle & error shape parser.
  - **Acceptance criteria:** Supports Bearer JWT header injection, standard `{ ok: false, error }` parsing, and mock adapter switch.
  - **Verification:** `npx tsc --noEmit` passes with zero `any`.
  - **Dependencies:** Coordinate DTO types with `shared/` draft.
  - **Files:** `src/api/client.ts`, `src/api/mocks/index.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`
- **DoD P0 — D1:** `src/theme.ts` & `<MotionConfig reducedMotion="user">` aktif, font Google terpasang, `client.ts` mendukung mock/live, zero Tailwind.

### D2 — Frontend HITL, Agent Log & Inventory
- [x] **P0-D2-1:** Create 100% synthetic UI mock fixtures for all 3 preset scenarios, `agent_runs` 3-stage logs, `LOW_STOCK`, `LOCKED`, `FAILED`, and `FAQ_CLOSED`. *(Owner: Hana · 2026-12-23 · `src/api/mocks/{agentRuns,inventory,orders,hanaHandlers}.ts` wired into `data.ts` & `index.ts`)*
  - **Acceptance criteria:** Covers every state listed in `06-spec.md` §11.2 with realistic Indonesian copy & synthetic data only.
  - **Verification:** `npx tsc --noEmit` passes against UI/shared types.
  - **Dependencies:** None (use `06-spec.md` §9 DTO shapes).
  - **Files:** `src/api/mocks/orders.ts`, `src/api/mocks/inventory.ts`, `src/api/mocks/agentRuns.ts`
  - **Scope:** Medium (3 files) · **Skills:** `planning-and-task-breakdown`, `api-and-interface-design`
- [x] **P0-D2-2:** Define frontend props/view-model types for Agent Log, Approval Decision Card, and Inventory/Restock panels. *(Owner: Hana · 2026-12-23 · `src/components/{agent,approvals,inventory}/types.ts`)*
  - **Acceptance criteria:** Zero duplicate backend math; props map cleanly to API contract `06-spec.md` §9.
  - **Verification:** `npx tsc --noEmit` clean.
  - **Dependencies:** None.
  - **Files:** `src/components/agent/types.ts`, `src/components/approvals/types.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`
- **DoD P0 — D2:** Semua skenario state UI terwakili fixture sintetis, D2 siap bangun UI P1–P5 tanpa menunggu backend.

### D3 — Backend Core, Turso DB & DevOps
- [x] **P0-D3-1:** Add `.gitignore`, `.env.example`, `package.json`, `vite.config.ts`, `vercel.json`, `tsconfig.json`, `drizzle.config.ts`.
  - **Acceptance criteria:** `.gitignore` ignores `.env`, `node_modules/`, `dist/`, `.vercel/`; dependencies match `SETUP.md` (no Tailwind CSS).
  - **Verification:** `git status` never shows `.env`; `npm install` completes cleanly.
  - **Owner:** Oscar · **Date:** 2026-12-22 · **Evidence:** `npm install` (124 packages added, zero Tailwind), `npx tsc --noEmit` passed.
  - **Dependencies:** None.
  - **Files:** `.gitignore`, `.env.example`, `package.json`, `vite.config.ts`, `vercel.json`
  - **Scope:** Medium (5 files) · **Skills:** `code-review-and-quality`
- [x] **P0-D3-2:** Create Hono app entry (`api/index.ts`, `server/app.ts`, `server/dev.ts`, `server/env.ts`) + `GET /api/health` + `shared/` Zod schemas.
  - **Acceptance criteria:** `shared/` exports Zod schemas & types for all endpoints in `06-spec.md` §9 + domain constants; `/api/health` validates DB.
  - **Verification:** `npx tsx server/dev.ts` responds `200 { ok: true, db: "ok" }`.
  - **Owner:** Oscar · **Date:** 2026-12-22 · **Evidence:** `app.request('/api/health')` returns `200` (`db: "unconfigured"` locally until Turso `.env` is supplied); `shared/` aligns with `src/api/types.ts`.
  - **Dependencies:** P0-D3-1.
  - **Files:** `api/index.ts`, `server/app.ts`, `server/dev.ts`, `server/env.ts`, `shared/index.ts`
  - **Scope:** Medium (5 files) · **Skills:** `api-and-interface-design`
- [x] **P0-D3-3:** Translate `schema.sql` to Drizzle `server/db/schema.ts`, configure `server/db/client.ts`, and apply DDL to Turso dev DB.
  - **Acceptance criteria:** All 10 tables, CHECK constraints, unique keys, and indexes exist in Turso dev.
  - **Verification:** Query `sqlite_master` on Turso dev confirms 10 tables.
  - **Owner:** Oscar · **Date:** 2026-12-23 · **Evidence:** `npx tsx server/db/migrate.ts` created & verified all 10 tables (`agent_runs`, `catalog_items`, `ledger_entries`, `materials`, `order_items`, `orders`, `production_slots`, `restock_drafts`, `stores`, `users`) on Turso.
  - **Dependencies:** P0-D3-1.
  - **Files:** `server/db/schema.ts`, `server/db/client.ts`, `server/db/schema.sql`
  - **Scope:** Small (3 files) · **Skills:** `api-and-interface-design`
- **DoD P0 — D3:** `.gitignore` & config repo hijau, `shared/` ter-merge, 10 tabel Turso dev aktif, `/api/health` = `200`.

### D4 — AI Agent, PDF/Email, QA & Deliverables
- [/] **P0-D4-1:** Verify external sandbox keys (Groq models, ImageKit) & coordinate Resend domain decision. (`Owner: Ridho` · `2026-12-23` · Groq live OK (`gpt-oss-20b/120b`, `qwen3.8-27b`); ImageKit upload/delete live OK tapi CDN GET `404 ENOENT` perlu cek dashboard. Domain Resend dialihkan ke Oscar/`P2-D3-3`.)
  - **Acceptance criteria:** Confirmation log saved locally (NO keys committed); Resend custom domain plan decided.
  - **Verification:** Test connectivity script returns OK locally without printing secrets.
  - **Dependencies:** None.
  - **Files:** None committed (local `.env` only).
  - **Scope:** XS · **Skills:** `planning-and-task-breakdown`
- [x] **P0-D4-2:** Define `AgentToolDeps` interface (`server/agent/contracts.ts`) + in-memory `server/stubs/mockDeps.ts` + QA checklist `tests/qa/checklist.md` (`TS-01`–`TS-12`). (`Owner: Ridho` · `2026-12-23` · Aligned ke `AgentStepLogDTO` Hana; `mockDeps.ts` cocok fixture `ord_pending_02_margin` (`HPP Rp36.500`, margin `27%`); `npx tsc --noEmit` exit 0.)
  - **Acceptance criteria:** D4 can run/test entire agent pipeline against `mockDeps` without DB access; checklist maps all 12 TS scenarios.
  - **Verification:** `npx tsc --noEmit` passes.
  - **Dependencies:** None (align with `06-spec.md` §5 & §13).
  - **Files:** `server/agent/contracts.ts`, `server/stubs/mockDeps.ts`, `tests/qa/checklist.md`
  - **Scope:** Small (3 files) · **Skills:** `api-and-interface-design`, `planning-and-task-breakdown`
- **DoD P0 — D4:** Layanan eksternal terverifikasi tanpa leak secret, `AgentToolDeps` + `mockDeps` siap, checklist `TS-01`–`TS-12` dibuat.

### Checkpoint P0: Sprint Zero
- [ ] Kickoff decisions agreed (email strategy, `ARP-` prefix, JWT mechanism, catalog photo upload scope).
- [ ] `npx tsc --noEmit` and `npm run build` pass; `GET /api/health` returns `200`.
- [ ] `shared/` merged to `main`; zero `.env` or secret values tracked in git.

---

## Phase 1 — Auth, Multi-Store Access & Fondasi UI Soft Garden (23–24 Des 2026)
**Coverage:** `FR-01`, `UC2`, `UC10`, `TS-01` · **Skills Phase:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `code-review-and-quality`

### D1
- [x] **P1-D1-1:** Build `StatusBadge` (always Lucide icon + text, WCAG-safe pairs) & `KpiRing` (`ProgressCircle` Chakra v3) + `Toaster`.
  - **Acceptance criteria:** All status variants match `05-design.md` §2.3; zero white text on `#8EA66B`/`#D8A2A2`.
  - **Verification:** Visual check on `/login` & dev harness at `375px` and `1440px`.
  - **Dependencies:** P0-D1-1 (mock-independent).
  - **Files:** `src/components/ui/StatusBadge.tsx`, `src/components/ui/KpiRing.tsx`, `src/components/ui/Toaster.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `antislop`
- [x] **P1-D1-2:** Build `AppShell` (Sidebar `240px` desktop + BottomNav `64px` mobile with safe-area + `CopyOrderLinkButton` + `ResetDemoDialog`) & `src/router.tsx`.
  - **Acceptance criteria:** Touch targets `>= 44px`; auth guard redirects unauthenticated users to `/login`.
  - **Verification:** Resize check `375px`, `768px`, `1024px`, `1440px` — no horizontal overflow.
  - **Dependencies:** P1-D1-1.
  - **Files:** `src/components/layout/AppShell.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/BottomNav.tsx`, `src/router.tsx`
  - **Scope:** Medium (4 files) · **Skills:** `design-taste-frontend`, `mobile-native`, `emil-design-eng`
- [x] **P1-D1-3:** Build `LoginPage` (`SoftGardenHeroCard`, `1-Click Demo Login`, tabs `Masuk` / `Daftar Toko Baru`) + `src/api/hooks/auth.ts`.
  - **Acceptance criteria:** Clear Indonesian copy; works with `VITE_USE_MOCKS=true` and live `/api/auth/*`.
  - **Verification:** Form validation & mock login/register flows tested in browser.
  - **Dependencies:** P0-D1-2.
  - **Files:** `src/pages/Login/LoginPage.tsx`, `src/pages/Login/AuthTabs.tsx`, `src/api/hooks/auth.ts`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native`
- **DoD P1 — D1:** `AppShell`, `LoginPage`, `StatusBadge`, `KpiRing` lolos cek WCAG, responsif `375px`–`1440px`, nol emoji ikon, siap toggle live auth.

### D2
- [x] **P1-D2-1:** Build shared feedback components (`PageHeader`, `EmptyStateCard`, `ErrorBannerSoft` `#FFDCDC` + Retry). *(Owner: Hana · 2026-12-23 · `src/components/ui/{PageHeader,EmptyStateCard,ErrorBannerSoft}.tsx`)*
  - **Acceptance criteria:** Consistent typography/spacing using `src/theme.ts` tokens; no hardcoded Tailwind classes.
  - **Verification:** Visual check + `npx tsc --noEmit`.
  - **Dependencies:** P0-D2-2.
  - **Files:** `src/components/ui/PageHeader.tsx`, `src/components/ui/EmptyStateCard.tsx`, `src/components/ui/ErrorBannerSoft.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`
- [x] **P1-D2-2:** Build `AgentReasoningLogPanel` & `LogStepItem` (Chakra `Timeline`/`Collapsible` + Motion staggered reveal + `JetBrains Mono` ms/JSON). *(Owner: Hana · 2026-12-23 · `src/components/agent/{AgentReasoningLogPanel,LogStepItem}.tsx`)*
  - **Acceptance criteria:** Renders `RUNNING`, `DONE`, `WARNING`, `LOCKED`, `FAILED` from P0 mocks; animates `transform`/`opacity` only.
  - **Verification:** Render all fixture states; verify `prefers-reduced-motion` respected.
  - **Dependencies:** P0-D2-1, P0-D2-2.
  - **Files:** `src/components/agent/AgentReasoningLogPanel.tsx`, `src/components/agent/LogStepItem.tsx`
  - **Scope:** Small (2 files) · **Skills:** `design-taste-frontend`, `emil-design-eng`, `antislop`
- **DoD P1 — D2:** Feedback components & `AgentReasoningLogPanel` selesai & teruji memakai fixture tanpa menunggu BE.

### D3
- [x] **P1-D3-1:** Build `server/db/autoSeed.ts` (reusable store template) & `server/db/seed.ts` (demo store synthetic data + safe reset helper). (`Owner: Oscar` · `2026-12-24` · `npx tsx server/db/seed.ts` seeded `arumpuspa-demo` idempotently into Turso.)
  - **Acceptance criteria:** Seeds 3 order modes, decimal wrapping stock, bundle items (`Forget Me Not` 4 stems/pack), daily slots, 100% synthetic data.
  - **Verification:** `npx tsx server/db/seed.ts` runs idempotently on Turso dev.
  - **Dependencies:** P0-D3-3.
  - **Files:** `server/db/autoSeed.ts`, `server/db/seed.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`
- [x] **P1-D3-2:** Implement JWT middleware (`server/middleware/auth.ts`) & `server/routes/auth.ts` (`/auth/demo`, `/auth/register`, `/auth/login`, `/auth/me`, `/demo/reset`). (`Owner: Oscar` · `2026-12-24` · mounted in `server/app.ts` and wired to `/api/webhooks`; `43/43` unit/integration tests pass.)
  - **Acceptance criteria:** `storeId` extracted ONLY from verified JWT; `password_hash` never returned; `/demo/reset` returns `403` for non-demo store.
  - **Verification:** Test login, register Store B auto-seed, cross-tenant check, and reset guard.
  - **Dependencies:** P1-D3-1.
  - **Files:** `server/middleware/auth.ts`, `server/routes/auth.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- [x] **P1-D3-3:** Implement pure deterministic `server/domain/*` (`pricing.ts`, `inventoryWaste.ts`, `slotCheck.ts`, `budgetComposer.ts`) + unit tests. (`Owner: Oscar` · `2026-12-23` · `tests/domain/domain.test.ts` pass; zero I/O, zero LLM math.)
  - **Acceptance criteria:** Wrapping `1.5/2.5/3.5`, ribbon `0.8/1.2/1.8`, fee `30%/70%`, overhead `Rp2.500`, `round2`, min 2 bunga, bundle `stems_per_pack`, `CUSTOM_BUDGET` <= budget.
  - **Verification:** Unit tests in `tests/domain/` pass 100%.
  - **Dependencies:** P0-D3-2 (`shared/` constants).
  - **Files:** `server/domain/pricing.ts`, `server/domain/inventoryWaste.ts`, `server/domain/slotCheck.ts`, `server/domain/budgetComposer.ts`, `tests/domain/domain.test.ts`
  - **Scope:** Medium (5 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P1 — D3:** Auth + multi-store isolation + seed + 100% pure domain rules lulus unit test tanpa bergantung pada FE/Agent.

### D4
- [x] **P1-D4-1:** Implement `server/agent/groqClient.ts` (3-stage model env config, `15s` timeout, fallback `openai/gpt-oss-120b` with `parallel_tool_calls: false`, telemetry). (`Owner: Ridho` · `2026-12-23` · `npx tsc --noEmit` exit 0; `npx tsx --test tests/agent/groqClient.test.ts` 6/6 pass.)
  - **Acceptance criteria:** Auto-retries on `429`/timeout/invalid JSON using fallback; records model name & duration `ms`; never logs API keys.
  - **Verification:** Unit test mocks primary failure and verifies fallback succeeds.
  - **Dependencies:** P0-D4-2.
  - **Files:** `server/agent/groqClient.ts`, `tests/agent/groqClient.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- [x] **P1-D4-2:** Implement Stage 1 `server/agent/triage.ts` (`ORDER_REQUEST` vs `FAQ_GREETING`, JSON mode + Zod validation) + tests. (`Owner: Ridho` · `2026-12-23` · `npx tsc --noEmit` exit 0; `npx tsx --test tests/agent/triage.test.ts` 2/2 pass.)
  - **Acceptance criteria:** Correctly classifies greeting/FAQ vs bouquet order with confidence score.
  - **Verification:** `tests/agent/triage.test.ts` passes with mocked responses & 1 optional live smoke test.
  - **Dependencies:** P1-D4-1.
  - **Files:** `server/agent/triage.ts`, `tests/agent/triage.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P1 — D4:** Groq multi-model client + fallback & Stage 1 triage lulus test terisolasi di atas `mockDeps`.

### Checkpoint P1: Auth, Multi-Store & Domain Foundation
- [ ] **TS-01 PASS:** 1-Click Demo Login, Register Store B (auto-seed), cross-tenant `404`, Reset Demo aman.
- [ ] Unit tests `tests/domain/*` & `tests/agent/*` pass; `npx tsc --noEmit && npm run build` green.

---

## Phase 2 — Inventory, Katalog BOM & Public Store Order Link (25–26 Des 2026)
**Coverage:** `FR-02`, `FR-03`, `UC1`, `UC3`, `TS-02`, `TS-03` · **Skills Phase:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `code-review-and-quality`

### D1
- [x] **P2-D1-1:** Build `/order/:storeSlug` (`PublicOrderPage`, `CatalogHintCards`, `PublicOrderForm`, `OrderReceiptConfirmation`, friendly 404).
  - **Acceptance criteria:** Mobile-first `max-w 560px`, `Lora` heading, inputs `>= 16px` with visible labels, shows reference code *"Sedang ditinjau penjual"*.
  - **Verification:** Test valid/invalid slug at `375px` & `1440px` (no horizontal scroll or iOS zoom).
  - **Dependencies:** P1-D1-1 (mock-ready).
  - **Files:** `src/pages/PublicOrder/PublicOrderPage.tsx`, `src/pages/PublicOrder/PublicOrderForm.tsx`, `src/pages/PublicOrder/CatalogHintCards.tsx`, `src/api/hooks/publicOrder.ts`
  - **Scope:** Medium (4 files) · **Skills:** `design-taste-frontend`, `mobile-native`, `antislop`, `antislop-copywriting`
- **DoD P2 — D1:** Halaman publik `/order/:storeSlug` cantik, mobile-native, copy ramah, slug 404 aman.

### D2
- [x] **P2-D2-1:** Build `MaterialsTable` (+ mobile card fallback) & `QuickStockOpnameControl` (decimal `0.5` input, `>= 44px` `+`/`-` buttons, `LOW_STOCK` badge). *(Owner: Hana · 2026-12-23 · `src/components/inventory/{MaterialsTable,QuickStockOpnameControl,MaterialFormDialog}.tsx`)*
  - **Acceptance criteria:** Preserves decimal values (`3.5 lembar`), `tabular-nums`, icon+text warning badges.
  - **Verification:** Verify `3.5` survives mock/live reload & `<= min_stock` highlights properly.
  - **Dependencies:** P1-D2-1 (mock-ready).
  - **Files:** `src/components/inventory/MaterialsTable.tsx`, `src/components/inventory/QuickStockOpnameControl.tsx`, `src/components/inventory/MaterialFormDialog.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `mobile-native`, `antislop`, `emil-design-eng`
- [x] **P2-D2-2:** Build `CatalogGrid` + `CatalogFormDialog` (BOM items, `stems_per_pack`, `craft_minutes`) & assemble `InventoryPage` segmented tabs. *(Owner: Hana · 2026-12-23 · `src/components/inventory/{CatalogGrid,CatalogFormDialog}.tsx`, `src/pages/Inventory/InventoryPage.tsx`, `src/api/hooks/inventory.ts`)*
  - **Acceptance criteria:** Tabs `Stok Bahan`, `Katalog Buket`, `Draf Restock AI` (ready shell for P5) switch cleanly with badge slot.
  - **Verification:** Create/edit catalog item with BOM works at `375px` & `1440px`.
  - **Dependencies:** P2-D2-1.
  - **Files:** `src/components/inventory/CatalogGrid.tsx`, `src/components/inventory/CatalogFormDialog.tsx`, `src/pages/Inventory/InventoryPage.tsx`, `src/api/hooks/inventory.ts`
  - **Scope:** Medium (4 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`
- **DoD P2 — D2:** `/inventory` lengkap untuk stok desimal, quick opname, dan katalog BOM responsif di desktop & mobile.

### D3
- [x] **P2-D3-1:** Build `server/routes/materials.ts` (`GET/POST/PATCH` + `stockDelta` rounded `round2`) & `server/routes/catalog.ts` (`GET/POST/PATCH` + BOM validation). (`Owner: Oscar` · `2026-12-24` · strict `store_id` scoping, batch BOM ownership check via `inArray`.)
  - **Acceptance criteria:** Every query scoped to `session.storeId`; cross-tenant IDs return `404`.
  - **Verification:** Integration test in `tests/routes/inventory.test.ts` checks decimal precision & isolation.
  - **Dependencies:** P1-D3-2, P1-D3-3.
  - **Files:** `server/routes/materials.ts`, `server/routes/catalog.ts`, `tests/routes/inventory.test.ts`
  - **Scope:** Small (3 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- [x] **P2-D3-2:** Build `server/middleware/rateLimit.ts` & `server/routes/publicOrders.ts` (`GET /public/stores/:slug`, `POST /public/stores/:slug/orders` using `OrderIntakeRunner` stub). (`Owner: Oscar` · `2026-12-24` · fixed-window IP rate limit, zero stock deduction on intake.)
  - **Acceptance criteria:** Unknown slug returns `404`; public order creates `PENDING_APPROVAL` with zero stock deduction; rate-limited against spam.
  - **Verification:** Test valid/invalid slug & confirm `materials.stock_qty` unchanged.
  - **Dependencies:** P1-D3-1.
  - **Files:** `server/middleware/rateLimit.ts`, `server/routes/publicOrders.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- [x] **P2-D3-3:** Build `server/services/mailer.ts` (`resend` with PDF Buffer attachment + ImageKit URL link + isolated error status `SENT`/`FAILED`/`SKIPPED_NO_EMAIL`) & handle Resend domain verification. (`Owner: Oscar` · dialihkan dari Ridho `P2-D4-2`, `2026-12-23` · `tests/services/mailer.test.ts` 3/3 pass; configured with `arumpuspa.simgun.my.id` in local `.env`.)
  - **Acceptance criteria:** Email failures return structured `{ status: 'FAILED' }` instead of crashing; empty email returns `SKIPPED_NO_EMAIL`; zero `RESEND_API_KEY` logging.
  - **Verification:** `tests/services/mailer.test.ts` tests success, failure, and missing-email paths.
  - **Dependencies:** `P2-D4-1` (`pdfInvoice.ts` selesai).
  - **Files:** `server/services/mailer.ts`, `tests/services/mailer.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `antislop-copywriting`, `code-review-and-quality`
- **DoD P2 — D3:** API `/materials`, `/catalog`, `/public/stores/:slug/*` terisolasi `store_id`, stok desimal akurat, rate limit aktif, serta `mailer.ts` Resend siap pakai.

### D4
- [x] **P2-D4-1:** Build `server/services/pdfInvoice.ts` (`pdfkit` → `Buffer` Nota PDF Soft Garden format). (`Owner: Ridho` · `2026-12-23` · `pdfInvoice.ts` `311` baris, slot opsional `paymentSimulationUrl` ADR-002 siap; `tests/services/pdfInvoice.test.ts` 2/2 pass; visual PDF A4 diverifikasi rapi.)
  - **Acceptance criteria:** Renders store name, `orderCode`, pickup datetime, buyer name, items, card text, total, payment status, pickup notes; readable with no broken glyphs.
  - **Verification:** Generate sample PDF & open visually to verify layout & numbers.
  - **Dependencies:** P0-D4-2 (uses typed invoice input).
  - **Files:** `server/services/pdfInvoice.ts`, `tests/services/pdfInvoice.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `antislop-copywriting`
- [x] **P2-D4-2:** Build `server/services/imagekit.ts` (`@imagekit/nodejs` `toFile` upload) with isolated error handling. (`Owner: Ridho` · `2026-12-23`, updated `2026-12-24` · `imagekit.ts` & `tests/services/imagekit.test.ts` 5/5 pass; root-cause tabrakan URL endpoint `/arumpuspa` teratasi via folder `/arumpuspa-media/`, 22/22 foto katalog terunggah & terverifikasi `200 OK` dari CDN, `public/catalog/` dihapus; bagian Resend `mailer.ts` dialihkan ke Oscar/`P2-D3-3`.)
  - **Acceptance criteria:** Upload failures return structured `{ ok: false, status: 'MISSING_CONFIG' | 'FAILED' }` instead of crashing; zero secret logging.
  - **Verification:** `tests/services/imagekit.test.ts` tests success & failure paths.
  - **Dependencies:** None.
  - **Files:** `server/services/imagekit.ts`, `tests/services/imagekit.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P2 — D4:** PDF Nota & upload ImageKit siap pakai dengan error terisolasi; `mailer.ts` dialihkan ke Oscar (`P2-D3-3`).

### Checkpoint P2: Inventory & Public Order
- [ ] **TS-02 PASS:** Decimal stock `3.5` & quick opname `LOW_STOCK`.
- [ ] **TS-03 PASS:** `/order/:storeSlug` valid/404 flow creates `PENDING_APPROVAL` without deducting stock.
- [ ] Sample Nota PDF inspected visually.

---

## Phase 3 — 3-Stage AI Agent Engine, Inbox Simulator & Live Reasoning Log (27–28 Des 2026)
**Coverage:** `FR-04`–`FR-08`, `UC4`, `UC5`, `TS-04`–`TS-07`, `TS-12` · **Skills Phase:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting`, `debugging-and-error-recovery`, `code-review-and-quality`

### D1
- [x] **P3-D1-1:** Add `src/utils/format.ts` (Rupiah, `0,5 lembar`, Indonesian datetime, `ms`), harden `client.ts` (`401` redirect, `409`/`502` friendly messages), and scaffold `SummaryMetricCards.tsx` for `/ledger`.
  - **Acceptance criteria:** Consistent `tabular-nums` formatters reused across pages; no duplicate formatting helpers.
  - **Verification:** `Owner: Hakim` · `2026-12-22` · `npx tsc --noEmit && vite build` passed (`11.59s`); Node 24 assertions passed on `src/utils/format.ts` (`0`, `130000`, `-12500`, `NaN`, `1.5`, `0.5`, `12`, `3.5 lembar`, `42.5%`, `240 ms`, `1,4 dtk`, `22 Des 2026, 10.00`).
  - **Dependencies:** P0-D1-2.
  - **Files:** `src/utils/format.ts`, `src/api/client.ts`, `src/pages/Ledger/SummaryMetricCards.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`
- **DoD P3 — D1:** Formatter terpusat, global error mapping bersih, `SummaryMetricCards` siap data live P5.

### D2
- [x] **P3-D2-1:** Build `InboxPage` (desktop 45%/55%, mobile stacked): `ChatPasteForm` (inline `< 5` char validation), `PresetSimulatorCards` (3 presets), `IncomingOrderList`, wired to `AgentReasoningLogPanel` + `Tinjau & Setujui →` + soft `#FFDCDC` retry banner. *(Owner: Hana · 2026-12-23 · `src/pages/Inbox/*`, `src/api/hooks/inbox.ts`)*
  - **Acceptance criteria:** FAQ messages show reply draft without fake order; 3 presets show staged steps ending at `PENDING_APPROVAL`; `502` shows retryable banner (zero blank screen).
  - **Verification:** Test all 3 presets + FAQ + short chat + error state at `375px` & `1440px`.
  - **Dependencies:** P1-D2-2 (works with mocks then live).
  - **Files:** `src/pages/Inbox/InboxPage.tsx`, `src/pages/Inbox/ChatPasteForm.tsx`, `src/pages/Inbox/PresetSimulatorCards.tsx`, `src/pages/Inbox/IncomingOrderList.tsx`, `src/api/hooks/inbox.ts`
  - **Scope:** Medium (5 files) · **Skills:** `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting`
- **DoD P3 — D2:** `/inbox` & Live Reasoning Log interaktif untuk paste, 3 preset, FAQ, dan error recovery.

### D3
- [x] **P3-D3-1:** Build `server/services/agentDeps.ts` (real Turso + `server/domain/*` implementation of `AgentToolDeps`) & `server/services/orderIntake.ts` (saves `orders`/`order_items`/`agent_runs` at `PENDING_APPROVAL`). (`Owner: Oscar` · `2026-12-24` · `createTursoAgentDeps()` wired directly into `/api/webhooks` inside `server/app.ts`, zero stock/slot/ledger mutation on checkpoint.)
  - **Acceptance criteria:** Zero stock/slot/ledger mutation during intake; `store_id` enforced on all queries; wire into `publicOrders.ts`.
  - **Verification:** Integration test in `tests/services/agentDeps.test.ts` verifies `TS-07` rules (min 2 bunga, bundle `4 stems/pack`).
  - **Dependencies:** P1-D3-3, P0-D4-2 (`AgentToolDeps`).
  - **Files:** `server/services/agentDeps.ts`, `server/services/orderIntake.ts`, `server/routes/publicOrders.ts`, `tests/services/agentDeps.test.ts`
  - **Scope:** Medium (4 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P3 — D3:** `agentDeps` & `orderIntake` nyata terhubung Turso + domain deterministik; `publicOrders` terhubung agent pipeline.

### D4
- [x] **P3-D4-1:** Implement `server/agent/tools.ts` (6–7 deterministic tool wrappers with Zod input/output schemas) & `server/agent/composer.ts` (Stage 3 DM/WA reply & restock summary). (`Owner: Ridho` · `2026-12-23` · 6 tool deterministik + filter `BUYER_FACING_WARNING_CODES` agar warning internal stok/margin tidak bocor ke pembeli; `npx tsc --noEmit` exit 0.)
  - **Acceptance criteria:** All numbers originate from `deps.runDomainRules`; reply copy is warm, concise Bahasa Indonesia with no AI clichés.
  - **Verification:** `npx tsc --noEmit` & mocked composer tests.
  - **Dependencies:** P1-D4-1.
  - **Files:** `server/agent/tools.ts`, `server/agent/composer.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `antislop-copywriting`
- [x] **P3-D4-2:** Implement `server/agent/orchestrator.ts` (adaptive tool loop + fallback `openai/gpt-oss-120b`), `server/agent/runner.ts`, & `server/routes/webhooks.ts` (`POST /api/webhooks/chat-intake`). (`Owner: Ridho` · `2026-12-23` · Unit `orchestrator.test.ts` 4/4 pass, total 17/17 pass; live smoke test Groq Preset 1 & Non-Catalog PASS di atas `mockDeps`. Mount ke `server/app.ts` & swap `agentDeps` menunggu Oscar.)
  - **Acceptance criteria:** Accepts seller JWT or `x-webhook-secret`; FAQ stops at `FAQ_CLOSED` (no `orders` row); triggers substitution tool when stock short; logs model + `ms` + warnings.
  - **Verification:** `tests/agent/orchestrator.test.ts` covers `TS-04`, `TS-05`, `TS-06`, `TS-07`, `TS-12`.
  - **Dependencies:** P3-D4-1, P1-D4-2.
  - **Files:** `server/agent/orchestrator.ts`, `server/agent/runner.ts`, `server/routes/webhooks.ts`, `tests/agent/orchestrator.test.ts`
  - **Scope:** Medium (4 files) · **Skills:** `api-and-interface-design`, `debugging-and-error-recovery`, `code-review-and-quality`
- **DoD P3 — D4:** Full 3-stage Groq pipeline + fallback + `/webhooks/chat-intake` lulus test di atas `mockDeps` & `agentDeps`.

### Checkpoint P3: AI Agent & Live Log
- [ ] **TS-04, TS-05, TS-06, TS-07, TS-12 PASS** end-to-end.
- [ ] No LLM-computed prices/HPP/stock anywhere; all files `< 500` lines.

---

## Phase 4 — HITL Approval Gate & Non-Catalog Lock (29 Des 2026)
**Coverage:** `FR-09`, `UC6`, `TS-08` · **Skills Phase:** `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `api-and-interface-design`, `code-review-and-quality`

### D1
- [x] **P4-D1-1:** Add live `PENDING_APPROVAL` badge counter to `Sidebar`/`BottomNav` & build `LedgerEntriesTable` + `ProductionSlotsPanel` (ready for P5).
  - **Acceptance criteria:** Badge reflects React Query count cleanly; table has mobile card fallback & `tabular-nums`.
  - **Verification:** `Owner: Hakim` · `2026-12-22` · `npx tsc --noEmit && vite build` passed (`6.84s`); all files `< 500` lines (`LedgerEntriesTable.tsx`: 389, `ProductionSlotsPanel.tsx`: 181, `Sidebar.tsx`: 195, `BottomNav.tsx`: 86). Responsive browser visual check deferred to Phase 5 (`LedgerPage` mount) & Phase 6 audit.
  - **Dependencies:** P1-D1-2, P3-D1-1.
  - **Files:** `src/components/layout/Sidebar.tsx`, `src/components/layout/BottomNav.tsx`, `src/pages/Ledger/LedgerEntriesTable.tsx`, `src/pages/Ledger/ProductionSlotsPanel.tsx`
  - **Scope:** Medium (4 files) · **Skills:** `design-taste-frontend`, `mobile-native`, `antislop`, `antislop-copywriting`
- **DoD P4 — D1:** Badge `Approval` live, komponen tabel & slot `/ledger` responsif tanpa overflow.

### D2
- [x] **P4-D2-1:** Build `ApprovalsPage`, `PendingQueueList`, `KpiRingsBar`, `DecisionCard` (demand vs AI composition, HPP breakdown, warnings `#FFF9D6`/`#FFDCDC`). *(Owner: Hana · 2026-12-23 · `src/pages/Approvals/ApprovalsPage.tsx`, `src/components/approvals/{PendingQueueList,KpiRingsBar,DecisionCard}.tsx`, `src/api/hooks/approvals.ts`)*
  - **Acceptance criteria:** Displays exact backend numbers (`tabular-nums`); links to agent reasoning log.
  - **Verification:** Visual check all warning states with fixtures at `375px` & `1440px`.
  - **Dependencies:** P1-D1-1, P0-D2-1.
  - **Files:** `src/pages/Approvals/ApprovalsPage.tsx`, `src/components/approvals/PendingQueueList.tsx`, `src/components/approvals/KpiRingsBar.tsx`, `src/components/approvals/DecisionCard.tsx`, `src/api/hooks/approvals.ts`
  - **Scope:** Medium (5 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`
- [x] **P4-D2-2:** Build `NonCatalogPricingBox` (unlock transition `#FFDCDC` → `#EDF2E4` + Motion spring), `ReplyDraftEditor`, `RejectReasonDialog`, & mobile `StickyActionBar`. *(Owner: Hana · 2026-12-23 · `src/components/approvals/{NonCatalogPricingBox,ReplyDraftEditor,RejectReasonDialog,StickyActionBar}.tsx`)*
  - **Acceptance criteria:** `Approve` & `Edit & Approve` disabled until every non-catalog item has price, cost, and `craft_minutes`; `Reject` requires reason dialog.
  - **Verification:** Test lock/unlock interaction & `whileTap` tactile press at `375px`.
  - **Dependencies:** P4-D2-1.
  - **Files:** `src/components/approvals/NonCatalogPricingBox.tsx`, `src/components/approvals/ReplyDraftEditor.tsx`, `src/components/approvals/RejectReasonDialog.tsx`, `src/components/approvals/StickyActionBar.tsx`
  - **Scope:** Medium (4 files) · **Skills:** `emil-design-eng`, `mobile-native`, `antislop`
- **DoD P4 — D2:** `/approvals` & Non-Catalog Lock UI lengkap, animasi unlock halus, `StickyActionBar` nyaman di mobile.

### D3
- [x] **P4-D3-1:** Build pure `server/domain/approvalGuard.ts` (validate status, enforce Non-Catalog Lock, recalculate deterministic HPP/margin/wrapping/slots on edit) + unit tests. (`Owner: Oscar` · `2026-12-23` · `tests/domain/approvalGuard.test.ts` 3/3 pass.)
  - **Acceptance criteria:** Returns typed error codes (`NON_CATALOG_LOCKED`, `INVALID_STATUS`, `INSUFFICIENT_STOCK`); recalculates deterministically.
  - **Verification:** `tests/domain/approvalGuard.test.ts` passes all cases.
  - **Dependencies:** P1-D3-3.
  - **Files:** `server/domain/approvalGuard.ts`, `tests/domain/approvalGuard.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P4 — D3:** Guard & recalculation pure domain lulus unit test 100%, siap dipakai `orderCommit` & route `orders`.

### D4
- [x] **P4-D4-1:** Implement `server/routes/orders.ts` (`GET /orders`, `GET /orders/:id`, `POST /orders/:id/reject`, plus `POST /orders/:id/approve` guard stub returning `409` on lock). (`Owner: Ridho` · `2026-12-24` · Terhubung Turso via `tursoOrdersStore.ts` & ter-mount di `server/app.ts`; `46/46` tests pass, `tsc` & `build` exit 0.)
  - **Acceptance criteria:** Cross-tenant IDs return `404`; forced approve with unpriced non-catalog returns `409`; reject causes zero stock/slot/ledger change.
  - **Verification:** `tests/routes/ordersLock.test.ts` passes.
  - **Dependencies:** P4-D3-1 (can mock until merged).
  - **Files:** `server/routes/orders.ts`, `tests/routes/ordersLock.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P4 — D4:** Backend Non-Catalog Lock (`409`) & Reject aman tanpa efek samping, `store_id` terisolasi.

### Checkpoint P4: HITL Gate & Non-Catalog Lock
- [ ] **TS-08 PASS** in both UI (disabled button + unlock spring) and backend (`409 Conflict` when forced).
- [ ] Reject changes status to `REJECTED` with zero stock/slot/ledger side effects.

---

## Phase 5 — Atomic Post-Approval, Ledger, Nota PDF, Email & Proactive Restock (30–31 Des 2026)
**Coverage:** `FR-10`–`FR-12`, `UC7`–`UC9`, `TS-09`–`TS-11` · **Skills Phase:** `api-and-interface-design`, `debugging-and-error-recovery`, `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native`, `code-review-and-quality`

### D1
- [x] **P5-D1-1:** Assemble `LedgerPage` + `src/api/hooks/ledger.ts` (live `/ledger/summary`, PDF download link, `Kirim Ulang Email` button, payment & email badges).
  - **Acceptance criteria:** Totals match backend exactly; invalidates cleanly after approve/restock/reset.
  - **Verification:** `Owner: Hakim` · `2026-12-22` · `npx tsc --noEmit && vite build` passed (`7.25s`); wired `/admin/ledger` in `src/router.tsx`; mock `POST /orders/:id/resend-email` + `ord_confirmed_01` (`EMAIL_FAILED`) added for live preview (`VITE_USE_MOCKS=true`). Live backend integration check awaits Oscar/Ridho endpoints (`TS-09`–`TS-11`).
  - **Dependencies:** P3-D1-1, P4-D1-1 (mock-ready).
  - **Files:** `src/pages/Ledger/LedgerPage.tsx`, `src/api/hooks/ledger.ts`
  - **Scope:** Small (2 files) · **Skills:** `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native`
- **DoD P5 — D1:** `/ledger` live lengkap dengan omzet/HPP/restock/laba, unduh PDF, retry email, & slot panel.

### D2
- [x] **P5-D2-1:** Build `RestockDraftsPanel` (tab `Draf Restock AI` in `/inventory`: edit qty, subtotal, `Setujui Restock`/`Tolak`) + `src/api/hooks/restock.ts`. *(Owner: Hana · 2026-12-23 · `src/components/inventory/RestockDraftsPanel.tsx`, `src/api/hooks/restock.ts`)*
  - **Acceptance criteria:** Approving restock invalidates inventory & ledger queries; rejecting leaves stock untouched.
  - **Verification:** Test approve/reject restock flow at `375px` & `1440px`.
  - **Dependencies:** P2-D2-2.
  - **Files:** `src/components/inventory/RestockDraftsPanel.tsx`, `src/api/hooks/restock.ts`, `src/pages/Inventory/InventoryPage.tsx`
  - **Scope:** Small (3 files) · **Skills:** `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting`, `mobile-native`
- [x] **P5-D2-2:** Wire post-approval feedback in `/approvals` (anti double-submit loading/disabled state, toast, PDF download button, email `SENT`/`FAILED` retry + copy reply). *(Owner: Hana · 2026-12-23 · `src/components/approvals/PostApprovalBanner.tsx`, `src/pages/Approvals/ApprovalsPage.tsx`)*
  - **Acceptance criteria:** Double-clicking `Approve` triggers only 1 API call; `email_status = FAILED` still shows order `CONFIRMED` + retry & copy controls.
  - **Verification:** Simulate slow network & email failure state.
  - **Dependencies:** P4-D2-2.
  - **Files:** `src/pages/Approvals/ApprovalsPage.tsx`, `src/api/hooks/approvals.ts`
  - **Scope:** Small (2 files) · **Skills:** `emil-design-eng`, `antislop-copywriting`
- **DoD P5 — D2:** Draf Restock HITL ke-2 UI & feedback pasca-approve (PDF/email/retry/anti double-submit) selesai.

### D3
- [x] **P5-D3-1:** Implement atomic `server/services/orderCommit.ts` & `server/services/restockCommit.ts` (`db.transaction`, `round2` stock updates, slot locking, `ledger_entries`). (`Owner: Oscar` · `2026-12-24` · uses libSQL `transaction("write")` / `BEGIN IMMEDIATE`, `Map` BOM aggregation + single `IN (...)` batch query, guarded atomic updates, zero external I/O inside tx; `tests/services/atomicCommit.test.ts` 3/3 pass.)
  - **Acceptance criteria:** Concurrent double-approve succeeds once (`200`) and fails once (`409`); error inside tx rolls back completely; detects items `<= min_stock`.
  - **Verification:** `tests/services/atomicCommit.test.ts` verifies rollback & double-submit protection.
  - **Dependencies:** P4-D3-1.
  - **Files:** `server/services/orderCommit.ts`, `server/services/restockCommit.ts`, `tests/services/atomicCommit.test.ts`
  - **Scope:** Small (3 files) · **Skills:** `api-and-interface-design`, `debugging-and-error-recovery`, `code-review-and-quality`
- [x] **P5-D3-2:** Implement `server/routes/ledger.ts` (`GET /api/ledger/summary` with `?from=&to=`, entries, slots). (`Owner: Oscar` · `2026-12-24` · parallel DB reads via `Promise.all`, strict `store_id`, deterministic `netProfit`.)
  - **Acceptance criteria:** Scoped strictly to `session.storeId`; computes `netProfit` deterministically from ledger rows.
  - **Verification:** Test totals after revenue, COGS, and restock entries.
  - **Dependencies:** P5-D3-1.
  - **Files:** `server/routes/ledger.ts`
  - **Scope:** Small (1 file) · **Skills:** `api-and-interface-design`
- **DoD P5 — D3:** Transaksi atomik order & restock + `/ledger/summary` teruji rollback & anti race condition.

### D4
- [x] **P5-D4-1:** Complete `POST /orders/:id/approve` (commit → optional restock draft + Stage 3 summary → PDF → ImageKit w/ fallback → Resend isolated), `GET /orders/:id/invoice.pdf`, `POST /orders/:id/resend-email`. (`Owner: Ridho` · `2026-12-24` · Terhubung ke `commitOrderApproval` Oscar + `runPostApprovalFulfillment` + insert `restock_drafts` & ter-mount di `server/app.ts`; `46/46` tests pass.)
  - **Acceptance criteria:** ImageKit fail falls back to local PDF stream; Resend fail keeps `CONFIRMED` + sets `email_status = 'FAILED'`.
  - **Verification:** `tests/integration/postApproval.test.ts` covers `TS-09`, `TS-10`, `TS-11` failure/success paths.
  - **Dependencies:** P2-D4-2, P5-D3-1.
  - **Files:** `server/routes/orders.ts`, `tests/integration/postApproval.test.ts`
  - **Scope:** Small (2 files) · **Skills:** `api-and-interface-design`, `debugging-and-error-recovery`, `code-review-and-quality`
- [x] **P5-D4-2:** Implement `server/routes/restock.ts` (`GET /restock-drafts`, `POST /:id/approve`, `POST /:id/reject`). (`Owner: Ridho` · `2026-12-24` · Terhubung ke `commitRestockApproval` Oscar via `tursoRestockStore.ts` & ter-mount di `server/app.ts`; `46/46` tests pass.)
  - **Acceptance criteria:** Approving calls `restockCommit`; rejecting leaves stock/ledger unchanged; cross-tenant returns `404`.
  - **Verification:** Integration test confirms `RESTOCK_EXPENSE` & stock increase.
  - **Dependencies:** P5-D3-1.
  - **Files:** `server/routes/restock.ts`
  - **Scope:** Small (1 file) · **Skills:** `api-and-interface-design`, `code-review-and-quality`
- **DoD P5 — D4:** Full post-approval orchestration (PDF/ImageKit/Resend/Restock) terisolasi aman & lulus test.

### Checkpoint P5: Circuit Breaker Gate (Target 31 Des, Hard Stop 1 Jan 2027)
- [ ] **TS-09, TS-10, TS-11 PASS** end-to-end.
- [ ] All 5 Must-Have pillars (`FR-01`–`FR-12`) green locally. Only if ALL green may team take optional Should-Have in P6.

---

## Phase 6 — Production Deployment, QA `TS-01`–`TS-12` & Polish (1–3 Jan 2027)
**Coverage:** `NFR-01`–`NFR-14`, `TS-01`–`TS-12`, `05-design.md` §7 · **Skills Phase:** `debugging-and-error-recovery`, `code-review-and-quality`, `mobile-native`, `emil-design-eng`, `antislop`, `design-taste-frontend`

### D1
- [x] **P6-D1-1:** Audit & fix D1 pages (`/login`, `/order/:storeSlug`, `/ledger`, `AppShell`) across `375px`, `768px`, `1024px`, `1440px` + WCAG contrast verification (`#4E5649`) + keyboard focus rings.
  - **Acceptance criteria:** Zero horizontal overflow; inputs `>= 16px`, buttons `>= 44px`; verified contrast `>= 4.5:1`.
  - **Verification:** `Owner: Hakim` · `2026-12-24` · Headless Chrome CDP audit verified all 8 routes (`/`, `/keranjang`, `/admin/login`, `/admin/inbox`, `/admin/approvals`, `/admin/inventory`, `/admin/ledger`, `/bayar/:orderCode`) × 4 viewports (`375px`, `768px`, `1024px`, `1440px`): **`32/32` `0px` horizontal overflow**, **`0` inputs `< 16px` at `375px`**, **`0` broken images (`23/23` incl. 22 ImageKit CDN)**, **`0` console/page errors**, **`0px` table overflow on `/admin/ledger` at `1440px`**, E2E interactive checks PASS (FAQ toggle, Request Budget → Cart, 1-Click Demo Login, QR Payment → Lunas); W3C WCAG 2.1 math passed 14/14 core pairs & 6/6 glass composites; `53/53` tests pass; `tsc --noEmit && vite build` passed (`12.60s`); `0` files `>= 500` lines. *(Note: local `.env.local` ran in `VITE_USE_MOCKS=true`; live Turso/Groq production smoke test tracked under `P6-D3-1` & `P6-D4-1`.)*
  - **Dependencies:** Checkpoint P5.
  - **Files:** D1-owned files as needed.
  - **Scope:** Medium · **Skills:** `mobile-native`, `design-taste-frontend`, `antislop`, `debugging-and-error-recovery`
- [x] **P6-D1-2:** *(Optional Should-Have ONLY if Must-Have 100% green)* Add payment status filter (`UNPAID`/`DP`/`PAID`) in `/ledger`. (`Owner: Hakim` · `2026-12-23` · Segmented glass tab filter `Semua / Lunas / DP / Belum Bayar` in `LedgerPage.tsx`.)
- **DoD P6 — D1:** Semua halaman D1 polished, WCAG verified, zero P0/P1 bugs.

### D2
- [ ] **P6-D2-1:** Audit & fix D2 pages (`/inbox`, `/approvals`, `/inventory`): Motion GPU-only (`transform`/`opacity`), `reducedMotion`, zero emoji UI, mobile sticky bar & touch feel.
  - **Acceptance criteria:** Zero console errors/warnings; smooth animations; all status badges have icon + text.
  - **Verification:** Test on desktop + mobile viewport / real phone browser.
  - **Dependencies:** Checkpoint P5.
  - **Files:** D2-owned files as needed.
  - **Scope:** Medium · **Skills:** `emil-design-eng`, `mobile-native`, `antislop`, `debugging-and-error-recovery`
- [ ] **P6-D2-2:** *(Optional Should-Have ONLY if Must-Have 100% green)* Add simple special-date slot capacity editor.
- **DoD P6 — D2:** Semua halaman D2 mobile-native feel, Motion clean, zero P0/P1 bugs.

### D3
- [ ] **P6-D3-1:** Deploy unified project to Vercel production, configure all production env vars, run prod Turso DDL + synthetic seed, verify CORS/health/timeouts.
  - **Acceptance criteria:** Live production URL works cleanly (`GET /api/health` `200`, `1-Click Demo Login`, `Reset Data Demo`).
  - **Verification:** Smoke test directly against production URL.
  - **Dependencies:** Checkpoint P5.
  - **Files:** Vercel/Turso prod env (no secrets in git).
  - **Scope:** Small · **Skills:** `debugging-and-error-recovery`, `code-review-and-quality`
- [x] **P6-D3-2:** Codebase audit: every file `< 500` lines, zero secret/PII/`password_hash` leaks, strict `store_id` scoping across every route. (`Owner: Oscar` · `2026-12-24` · 127 `.ts`/`.tsx` files audited: `0` files `>= 500` lines, `0` secret hits in `src/`/`server/`/`shared/`/`api/`/`docs/`.)
  - **Acceptance criteria:** Report clean; any oversized file refactored without behavior change.
  - **Verification:** Line-count script + grep audit + `npx tsc --noEmit && npm run build`.
  - **Dependencies:** None (parallel with P6-D3-1).
  - **Files:** Any refactored module.
  - **Scope:** Small · **Skills:** `code-review-and-quality`
- **DoD P6 — D3:** Prod Vercel live & stabil, security + modularity audit 100% bersih.

### D4
- [ ] **P6-D4-1:** Execute full `TS-01`–`TS-12` on **production URL** (desktop + mobile), verify Groq fallback (`TS-12`), record evidence in `tests/qa/results.md` *(Resend domain & external inbox check dialihkan ke Oscar / `P6-D3-1`)*.
  - **Acceptance criteria:** 12/12 `TS` scenarios marked PASS (with screenshot/log notes); real external email test documented.
  - **Verification:** Peer-checked QA sign-off.
  - **Dependencies:** P6-D3-1.
  - **Files:** `tests/qa/results.md`
  - **Scope:** Small · **Skills:** `debugging-and-error-recovery`, `code-review-and-quality`
- [ ] **P6-D4-2:** *(Optional Should-Have ONLY if Must-Have 100% green)* Export optional `n8n` WA bridge JSON in `/workflows/`.
- **DoD P6 — D4:** 12/12 `TS` PASS di produksi, domain Resend / fallback email terkonfirmasi, zero P0/P1 open bugs.

### Checkpoint P6: Production Ready
- [ ] Live Vercel URL healthy & verified until 19 Jan 2027.
- [ ] 12/12 `TS-01`–`TS-12` PASS; `npx tsc --noEmit && npm run build` pass.

---

## Phase 7 — Code Freeze, Submission Preliminary & Final Prep (4–6 Jan 2027; + 7–17 Jan Final)
**Coverage:** `SETUP.md` §8 & `project-context.md` §1b · **Skills Phase:** `antislop-copywriting`, `antislop`, `code-review-and-quality`, `planning-and-task-breakdown`

### D1
- [ ] **P7-D1-1:** Create Poster Karya `4:5` (`1080×1350 px`) Soft Garden style with scannable no-login QR Code + capture 3–6 synthetic screenshots for Proposal.
  - **Verification:** Scan QR code on 2 separate phones → opens live demo directly.
  - **Files:** Poster asset & synthetic screenshot folder.
  - **Skills:** `antislop`, `antislop-copywriting`, `design-taste-frontend`
- **DoD P7 — D1:** Poster 4:5 siap submit + QR verified + screenshot sintetis bersih.

### D2
- [ ] **P7-D2-1:** Record & finalize **one-take Demo Video** (`90s–180s`, `>= 720p`, no cuts) showing end-to-end flow (`/order` → `/inbox` preset + Log → Lock → Approve → PDF/Email → Restock → `/ledger` → Reset).
  - **Verification:** Full playback check (duration, resolution, audio, 100% synthetic data).
  - **Files:** Demo script + final video link/file.
  - **Skills:** `antislop-copywriting`
- **DoD P7 — D2:** Video demo one-take sesuai durasi & kualitas rubrik.

### D3
- [ ] **P7-D3-1:** Complete 9-section public `README.md` (architecture, setup, demo credentials, dependency licenses, AI tool declaration, uptime through 19 Jan 2027), run final secret/PII scan, tag `v1.0.0-prelim` (push ONLY after explicit human confirmation).
  - **Verification:** GitHub repo public, `README.md` complete, zero secrets in git history.
  - **Files:** `README.md`
  - **Skills:** `code-review-and-quality`, `antislop-copywriting`
- **DoD P7 — D3:** Repo publik rapi, `README.md` 9 bagian lengkap, Code Freeze tag siap.

### D4
- [ ] **P7-D4-1:** Finalize Proposal Teknis PDF (max 10 content pages + 1 IEEE references page + 5 appendix pages w/ 3–6 screenshots, honest `n = 1` P1 disclosure + secondary data) & Surat Pernyataan Orisinalitas (AI disclosure).
  - **Verification:** Page count check, IEEE format check, AI disclosure present in both documents.
  - **Files:** Proposal PDF & Surat Orisinalitas PDF.
  - **Skills:** `antislop-copywriting`, `planning-and-task-breakdown`
- **DoD P7 — D4:** Proposal PDF & Surat Orisinalitas siap upload sebelum 6 Jan 2027 23.59 WIB.

### Checkpoint P7: Preliminary Complete (Code Freeze — 6 Jan 2027, 23.59 WIB)
- [ ] All 6 mandatory Preliminary deliverables verified by all 4 members.
- [ ] Post-Preliminary (11–17 Jan): Pitch Deck (deadline 16 Jan), Zoom demo rehearsal, cross-layer code-ownership walkthrough.
