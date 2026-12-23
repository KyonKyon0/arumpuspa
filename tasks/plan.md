# Implementation Plan: Arumpuspa (Agile Parallel Plan — 4 Orang, 8 Phase)

**Source specs (seluruh dokumen sudah dibaca & disinkronkan):**
- `AGENTS.md` — Operational rules, locked stack, modularitas `< 500` baris/file, HITL, WCAG, git safety
- `SETUP.md` — Bootstrap Vite + Hono + Turso + Chakra UI v3 + Groq + ImageKit + Resend + Vercel
- `README.md` — Repo stub (wajib dikembangkan jadi 9 bagian wajib sebelum Code Freeze)
- `schema.sql` — 10 tabel Turso (libSQL / SQLite), constraints, dan indeks
- `theme.ts` — Verified Chakra UI v3 Soft Garden tokens
- `docs/project-context.md` — Konteks Tech League 2026, rubrik, deadline 6 Jan 2027, deliverables
- `docs/01-discovery.md` — Problem statement, JTBD, temuan Responden P1 (`n = 1`), validasi lanjutan
- `docs/03-scope.md` — Appetite 16 hari, MoSCoW (5 pilar Must-Have, Should/Could/Won't-Have)
- `docs/04-prd.md` — `US-01`–`US-11`, `FR-01`–`FR-12`, `NFR-01`–`NFR-14`
- `docs/05-design.md` — Soft Garden WCAG pairs, pemetaan Chakra UI v3, Motion, responsive layout
- `docs/06-spec.md` — Arsitektur, UML/ERD, API Contract, aturan deterministik, `TS-01`–`TS-12`
- `docs/07-vibe-rules.md` — Engineering conventions & out-of-scope rules

> **Catatan Tracking:** Sesuai konvensi `planning-and-task-breakdown`, daftar task checklist tersimpan di [tasks/todo.md](./todo.md). Dokumen ini (`tasks/plan.md`) adalah rencana induk, arsitektur Agile, pemetaan skills, pembagian 4 orang paralel, dan Definition of Done per orang di setiap phase.

---

## 1. Overview & Perubahan Tim (3 → 4 Orang)

**Arumpuspa** adalah aplikasi web B2B *multi-store* berbasis *Agentic Operations Copilot* dengan *Human-in-the-Loop (HITL)* untuk pelaku usaha mikro buket bunga dan *custom gift*. Target *Code Freeze* adalah **6 Januari 2027 pukul 23.59 WIB** (16 hari dari 21 Des 2026), dengan *live deployment* aktif minimal hingga **19 Januari 2027 (23.59 WIB)**.

Dokumen awal (`project-context.md`, `03-scope.md`, `07-vibe-rules.md`) dirancang untuk **3 developer**. Atas kebutuhan tim saat ini, beban kerja dipecah rata menjadi **4 track independen paralel** dengan kepemilikan file yang **tidak saling tumpang tindih** agar meminimalkan *merge conflict* dan menghilangkan ketergantungan antarpersonal:

| Kode | Peran / Track | Wilayah File Eksklusif (Ownership) | Fokus Utama |
|---|---|---|---|
| **Hakim** | **Frontend Core, Design System & Public/Financial UX** | `src/theme.ts`, `src/main.tsx`, `src/router.tsx`, `src/api/client.ts`, `src/api/mocks/*`, `src/components/layout/*`, `src/components/ui/*`, `src/pages/Login/*`, `src/pages/PublicOrder/*`, `src/pages/Ledger/*` | Fondasi Soft Garden Chakra v3, AppShell responsif, `/login` (1-Click Demo & Daftar Toko), `/order/:storeSlug`, `/ledger`, komponen bersama (`StatusBadge`, `KpiRing`), mock adapter agar Hakim & Hana tidak menunggu BE |
| **Hana** | **Frontend HITL Workflows, Agent Log & Inventory UX** | `src/api/hooks/{inbox,approvals,inventory,restock}.ts`, `src/components/agent/*`, `src/components/approvals/*`, `src/components/inventory/*`, `src/pages/Inbox/*`, `src/pages/Approvals/*`, `src/pages/Inventory/*` | `/inbox` + 3 Preset Simulator + `AgentReasoningLogPanel`, `/approvals` + `DecisionCard` + `NonCatalogPricingBox` + sticky action bar, `/inventory` (stok desimal `0,5`, opname, katalog, tab Draf Restock AI), animasi Motion |
| **Oscar** | **Backend Core, Turso DB, Deterministic Domain, Resend Mailer & DevOps** | `package.json`, `vercel.json`, `vite.config.ts`, `tsconfig.json`, `drizzle.config.ts`, `.gitignore`, `.env.example`, `api/index.ts`, `shared/*`, `server/{app,dev,env}.ts`, `server/db/*`, `server/middleware/*`, `server/domain/*`, `server/routes/{auth,materials,catalog,publicOrders,ledger}.ts`, `server/services/{orderCommit,mailer}.ts`, `tests/domain/*` | Scaffold single-repo Vercel, kontrak Zod `shared/` (single source of truth), skema Drizzle/Turso + seed sintetis + auto-seed, JWT `store_id` guard, seluruh matematika deterministik murni, transaksi atomik `orderCommit`, **email Resend + verifikasi domain**, deployment Vercel/Turso |
| **Ridho** | **AI Agent Engine, PDF/ImageKit, QA & Deliverables** | `server/agent/*`, `server/services/{pdfInvoice,imagekit}.ts`, `server/routes/{webhooks,orders,restock}.ts`, `server/stubs/*`, `tests/{agent,integration,qa}/*`, `workflows/*` (opsional), `README.md`, dokumen submission (Proposal, Poster brief, Video script) | Orkestrasi Groq 3-stage (`triage`, `orchestrator` + fallback, `composer`, 6 tools), PDF Nota (`pdfkit`), upload ImageKit + fallback stream, route `/webhooks`, `/orders`, `/restock-drafts`, QA `TS-01`–`TS-12`, artefak Tech League |

---

## 2. Kerangka Kerja Agile (Scrum-Kanban Hybrid, 16 Hari)

Karena tenggat sangat ketat (*fixed time, variable scope*), digunakan **Scrum-Kanban Hybrid** dengan prinsip **Vertical Slicing** & **Contract-First Parallel Execution**:

### 2.1 Ritme & Artefak Agile
- **Sprint Length:** 1–3 hari per phase (**8 Phase / Sprint**: `P0` s.d. `P7`).
- **Kanban Board Columns:** `Backlog` → `Ready (DoR OK)` → `In Progress (WIP max 2/orang)` → `In Review (PR + Skill Review)` → `Integrated & Verified` → `Done (DoD OK)`.
- **Ceremonies Harian & Per Phase:**
  1. **Sprint Planning & Contract Sync (15 menit, awal phase):** Kunci perubahan Zod schema di `shared/` atau props komponen lintas track sebelum kode dimulai.
  2. **Daily Async Standup (10 menit, 09.00 WIB atau chat):** 3 poin: *(a) Done kemarin, (b) Fokus hari ini, (c) Blocker / kontrak yang berubah.*
  3. **Mid-Phase Integration Ping (10 menit, opsional):** Merge branch kecil ke `main` via PR singkat (target PR `< 300` baris diff).
  4. **Sprint Review & Demo (20 menit, akhir phase):** Demo vertical slice berjalan + cek acceptance criteria checkpoint.
  5. **Mini Retrospective (10 menit, akhir phase):** 1 hal dilanjutkan, 1 hal diperbaiki, 1 aksi konkret untuk phase berikutnya.
- **Branching Strategy:** `main` selalu buildable & hijau. Branch pendek per orang: `feat/<phase>-<owner>-<slice>` (contoh: `feat/p1-Oscar-auth-guard`). Merge kecil & sering (minimal 1x/hari).
- **Circuit Breaker (1 Januari 2027):** Fitur *Should-Have* (`n8n` `/workflows/*.json`, custom kapasitas tanggal khusus, filter status bayar) dan *Could-Have* (ekspor CSV, preset ke-4) **dibekukan total** jika 5 pilar *Must-Have* (`FR-01`–`FR-12`) belum hijau di URL produksi.

### 2.2 Global Definition of Ready (DoR)
Sebuah task boleh ditarik ke `In Progress` jika:
- [ ] Kontrak API / skema Zod / interface TypeScript terkait di `shared/` atau mock fixture sudah tersedia (tidak menebak bentuk data).
- [ ] Ukuran task `XS` / `S` / `M` (maks. ~5 file). Jika lebih besar, pecah dulu.
- [ ] Acceptance criteria (`<= 3` poin spesifik) & cara verifikasi sudah jelas.
- [ ] Skill relevan untuk task tersebut sudah diketahui dan dibaca bila perlu.

### 2.3 Global Definition of Done (DoD) — Berlaku untuk Semua Task & Semua Orang
- [ ] File modular **`< 500` baris/file** dan sesuai layer (`src/`, `server/routes/`, `server/domain/`, `server/agent/`, `server/services/`, `shared/`).
- [ ] `npx tsc --noEmit` lulus tanpa error TypeScript.
- [ ] `npm run build` sukses (untuk task yang menyentuh FE/build config).
- [ ] Tidak ada rahasia/API key/`.env`/`password_hash` di commit, log, maupun client bundle; 100% data sintetis.
- [ ] Sesuai `AGENTS.md`: **no Tailwind CSS**, **no emoji sebagai ikon UI** (pakai Lucide `strokeWidth={1.75}`), **no LLM math**, **strict `store_id` isolation**.
- [ ] Self-review + minimal 1 peer review memakai checklist `code-review-and-quality` sebelum merge ke `main`.
- [ ] **DoD Spesifik Per Orang** pada phase terkait telah tercentang 100%.

### 2.4 Strategi Paralel Tanpa Saling Tunggu (*No-Wait Protocol*)
```mermaid
flowchart LR
    P0["P0: Kunci shared/ Zod + Mock Fixtures + DB Interface"]
    P0 --> Hakim["Hakim: UI + MSW/Mock Adapter (Toggle VITE_USE_MOCKS)"]
    P0 --> Hana["Hana: UI + Mock Adapter + Storybook/Fixture State"]
    P0 --> Oscar["Oscar: DB + Domain Math + Core Routes + Unit Tests"]
    P0 --> Ridho["Ridho: Agent + PDF/IK/Resend + Stubbed Domain/DB Interfaces"]
    Hakim --> SYNC["Integration Swap (Matikan Mock, Jalankan TS-01..TS-12)"]
    Hana --> SYNC
    Oscar --> SYNC
    Ridho --> SYNC
```
1. **Contract-First (`shared/`):** Di **Phase 0**, seluruh Zod schemas, DTO types, error shape `{ ok: false, error: { code, message } }`, preset simulator, dan konstanta domain dikunci dulu.
2. **Frontend tidak menunggu Backend:** Hakim & Hana mengembangkan memakai typed API adapter (`src/api/client.ts`) yang mendukung `VITE_USE_MOCKS=true` dengan fixture realistis (termasuk state `PENDING_APPROVAL`, `LOCKED`, `WARNING`, `FAILED`, `FAQ_CLOSED`). Saat endpoint BE selesai, cukup ubah env ke `false` / hapus mock fallback.
3. **AI Agent tidak menunggu DB selesai:** Ridho mengembangkan `server/agent/*` dengan *dependency injection* interface (`AgentToolDeps`: `getCatalog`, `getMaterials`, `getSlot`, `runDomainRules`, `saveOrderCheckpoint`). Selama Oscar masih membangun Turso/domain, Ridho memakai `in-memory stub deps` (`server/stubs/`), lalu menukar implementasi nyata saat checkpoint integrasi.
4. **Backend Core tidak menunggu Agent/Resend selesai:** Oscar membangun `orderCommit`, `/public/stores/:slug/orders`, dan `/auth/*` memakai callback/interface `OrderIntakeRunner` & `PostApprovalHooks` (no-op stub default), sehingga seluruh unit & integration test DB Oscar langsung hijau mandiri.
5. **Satu file, satu pemilik:** Tidak ada dua orang mengedit file yang sama dalam phase yang sama (kecuali PR kecil pada `shared/` atau `server/app.ts` yang dikoordinasikan saat Standup).

---

## 3. Pemetaan Lengkap Skills Proyek (`.agents/skills/`)

### 3.1 Inventaris 9 Repo Skills + Aturan Pakai
| Skill | Path | Kapan WAJIB Dipakai | Kapan JANGAN Dipakai | Track Utama |
|---|---|---|---|---|
| `planning-and-task-breakdown` | `.agents/skills/planning-and-task-breakdown/SKILL.md` | Sprint planning P0, pemecahan task baru jika muncul blocker/scope shift, update `tasks/todo.md` | Perubahan 1 file sepele | Semua (Hakim–Ridho) |
| `api-and-interface-design` | `.agents/skills/api-and-interface-design/SKILL.md` | Merancang `shared/` Zod contracts, REST endpoints Hono, interface `AgentToolDeps`, boundary FE↔BE↔Agent | Styling CSS / copywriting murni | Oscar, Ridho, Hakim (API client) |
| `design-taste-frontend` | `.agents/skills/design-taste-frontend/SKILL.md` | Mendesain layout/halaman **Soft Garden** (Login, PublicOrder, Inbox, Approvals, Inventory, Ledger), visual hierarchy, responsive check | Backend/DB/agent logic | Hakim, Hana |
| `emil-design-eng` | `.agents/skills/emil-design-eng/SKILL.md` | Polish interaksi & animasi `motion/react`: press/hover, Non-Catalog Lock unlock spring, staggered log steps, popover/dialog origin, transition vs keyframe | Backend/DB/test-only | Hakim, Hana |
| `mobile-native` | `.agents/skills/mobile-native/SKILL.md` | Fix feel mobile (`375px`): `16px` input (no iOS zoom), `44px` tap target, safe-area BottomNav, `100dvh`, sticky hover, tap highlight, long-press | Desktop-only backend/logic | Hakim, Hana |
| `antislop` | `.agents/skills/antislop/SKILL.md` | Saat membuat/review UI, halaman web, komentar kode publik, dan copy agar terasa dirancang desainer (bukan AI slop) | **Dilarang/tidak relevan** untuk backend, data, infra, atau test-only | Hakim, Hana, Ridho (deliverables UI/poster) |
| `antislop-copywriting` | `.agents/skills/antislop-copywriting/SKILL.md` | Copywriting Bahasa Indonesia alami: CTA, empty states, error messages, draf balasan AI (`composer.ts`), `README.md`, Proposal, Poster | Logic backend murni tanpa teks pengguna | Hakim, Hana, Ridho (`composer.ts` & docs) |
| `code-review-and-quality` | `.agents/skills/code-review-and-quality/SKILL.md` | Multi-axis PR review (correctness, readability, architecture, security/`store_id`, performance) sebelum setiap merge & audit code freeze | Tidak ada (berlaku di semua PR) | Semua (Hakim–Ridho) |
| `debugging-and-error-recovery` | `.agents/skills/debugging-and-error-recovery/SKILL.md` | Root-cause debugging saat build gagal, TS error, Groq fallback/429, ImageKit/Resend fail, race condition transaksi, atau gagal `TS-01`–`TS-12` | Saat belum ada error / desain awal | Oscar, Ridho, Hakim, Hana (saat QA/bug) |

> **Skill/MCP Eksternal Opsional (jika terpasang di IDE anggota tim):**
> - `context7-mcp` — cek API terbaru Chakra UI v3 (`ProgressCircle`, `SegmentGroup`, `Dialog`, `Toaster`), Drizzle ORM (`libsql`), Hono, `@imagekit/nodejs`, `resend`, dan `groq-sdk`.
> - `tavily-search` — cek *rate limit* / model ID Groq terbaru atau aturan verifikasi domain Resend & data sekunder UMKM Indonesia untuk Proposal.

### 3.2 Matriks Penggunaan Skill per Phase
| Phase | `planning-and-task-breakdown` | `api-and-interface-design` | `design-taste-frontend` | `emil-design-eng` | `mobile-native` | `antislop` | `antislop-copywriting` | `code-review-and-quality` | `debugging-and-error-recovery` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **P0: Sprint Zero & Contracts** | ✅ | ✅ | ✅ | — | — | — | — | ✅ | — |
| **P1: Auth, Multi-Store & UI Shell** | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **P2: Inventory, Catalog & Public Order** | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **P3: AI Agent 3-Stage & Inbox Log** | — | ✅ | ✅ | ✅ | — | ✅ | ✅ | ✅ | ✅ |
| **P4: HITL Approvals & Non-Catalog Lock** | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **P5: Atomic Ledger, PDF, Email & Restock** | — | ✅ | ✅ | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| **P6: Prod Deploy, QA TS-01–12 & Polish** | — | — | ✅ | ✅ | ✅ | ✅ | — | ✅ | ✅ |
| **P7: Code Freeze & Tech League Pack** | ✅ | — | — | — | — | ✅ | ✅ | ✅ | ✅ |

---

## 4. Rencana Eksekusi Detail per Phase (8 Phase — 4 Orang Paralel)

### Phase 0 — Sprint Zero: Fondasi Repo, Kontrak API & Env (22 Des 2026)
- **Sprint Goal:** Repo single-deployment Vite + Hono siap jalan lokal, kontrak `shared/` & mock fixtures terkunci, schema Turso terpasang, dan akun layanan eksternal terverifikasi sehingga P1 dimulai serentak tanpa hambatan.
- **Relevan Specs:** `SETUP.md`, `AGENTS.md`, `schema.sql`, `theme.ts`, `06-spec.md` §7, §9, §10.3.
- **Skills Phase Ini:** `planning-and-task-breakdown`, `api-and-interface-design`, `design-taste-frontend`, `code-review-and-quality`.
- **Keputusan Awal Wajib (15 menit pertama):**
  1. Konfirmasi strategi email produksi (**Resend custom domain** vs fallback SMTP sementara).
  2. Konfirmasi kode pesanan prefix (`ARP-` vs `BLM-`) dan mekanisme auth (`Bearer JWT` vs `HttpOnly cookie`).
  3. Konfirmasi foto katalog MVP: URL opsional saja atau upload multipart ImageKit.
- **Protokol Paralel:** Oscar membuat scaffold repo + `shared/` stub di 2 jam pertama; Hakim, Hana, Ridho langsung bekerja menggunakan struktur DTO yang sudah disepakati di `06-spec.md` §9 (atau draft PR `shared/` bersama).

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Setup `index.html` (Google Fonts `Lora`, `Plus Jakarta Sans`, `JetBrains Mono` + viewport meta mobile), pindahkan `theme.ts` → `src/theme.ts`, buat `src/main.tsx` (`ChakraProvider` + `MotionConfig reducedMotion="user"` + `QueryClientProvider`), buat typed `src/api/client.ts` & flag `VITE_USE_MOCKS`. | `index.html`, `src/theme.ts`, `src/main.tsx`, `src/api/client.ts`, `src/api/mocks/data.ts` | `design-taste-frontend`, `api-and-interface-design` | Font Google terpasang, `system` Soft Garden aktif, `<MotionConfig reducedMotion="user">` membungkus root, **nol** Tailwind CSS, dan `src/api/client.ts` siap melayani mode mock/live. |
| **Hana** | Susun katalog fixture mock realistis (100% sintetis) untuk 3 preset simulator (`Custom Budget 80k`, `Paket 50k Full Crochet`, `Non-Catalog`), contoh `agent_runs` 3 tahap + FAQ + error fallback, contoh stok pecahan & restock draft; tulis tipe UI props `src/components/{agent,approvals,inventory}/types.ts`. | `src/api/mocks/{orders,inventory,agentRuns}.ts`, `src/components/agent/types.ts`, `src/components/approvals/types.ts` | `api-and-interface-design`, `planning-and-task-breakdown` | Seluruh skenario UI (`PENDING_APPROVAL`, `LOCKED`, `WARNING`, `FAQ_CLOSED`, `CONFIRMED`, `FAILED`, `LOW_STOCK`) terwakili 100% data sintetis tanpa menunggu BE; `tsc --noEmit` bersih. |
| **Oscar** | Buat `.gitignore`, `.env.example`, `package.json` (dependensi sesuai `SETUP.md`), `vite.config.ts` (proxy `/api`), `vercel.json`, `tsconfig.json`, `drizzle.config.ts`, `api/index.ts`, `server/{app,dev,env}.ts` (`GET /api/health`), `shared/` Zod schemas (semua DTO `06-spec.md` §9 + konstanta domain), dan `server/db/{schema,client}.ts` + eksekusi `schema.sql` ke Turso dev. | `.gitignore`, `.env.example`, `package.json`, `vite.config.ts`, `vercel.json`, `tsconfig.json`, `drizzle.config.ts`, `api/index.ts`, `server/{app,dev,env}.ts`, `shared/*`, `server/db/*` | `api-and-interface-design`, `code-review-and-quality` | `.gitignore` melindungi `.env`/`node_modules`/`dist`/`.vercel`; `npm run dev:api` & `GET /api/health` return `{ ok: true, db: "ok" }`; 10 tabel `schema.sql` aktif di Turso dev; `shared/` exports lengkap tanpa `any`. |
| **Ridho** | Siapkan & uji konektivitas sandbox eksternal (Groq key + cek model ID `llama-3.1-8b-instant`, `llama-3.3-70b-versatile`, `openai/gpt-oss-120b`; ImageKit key; Resend key + cek status domain); tulis interface kontrak `server/agent/contracts.ts` (`AgentToolDeps`) & `server/stubs/mockDeps.ts`; rancang kerangka checklist QA `tests/qa/checklist.md` (`TS-01`–`TS-12`). | `server/agent/contracts.ts`, `server/stubs/mockDeps.ts`, `tests/qa/checklist.md` | `api-and-interface-design`, `planning-and-task-breakdown` | Seluruh key eksternal terkonfirmasi hidup (disimpan lokal di `.env`, **tidak** di-commit); interface `AgentToolDeps` & `mockDeps` ter-type ketat; checklist `TS-01`–`TS-12` siap dipakai sepanjang sprint. |

- **Checkpoint P0:** `npm install`, `npx tsc --noEmit`, `npm run build` hijau; `GET /api/health` = `200`; `shared/` ter-merge ke `main`; tidak ada `.env` ter-track git.

---

### Phase 1 — Auth, Multi-Store Access & Fondasi UI Soft Garden (23–24 Des 2026)
- **Sprint Goal:** Pengguna dapat masuk lewat **1-Click Demo Login**, mendaftar toko baru (*auto-seed*), mereset data demo, dan seluruh matematika bisnis deterministik lulus unit test mandiri.
- **Coverage:** `FR-01`, `UC2`, `UC10`, `TS-01`, `NFR-07`, `NFR-09`.
- **Skills Phase Ini:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `code-review-and-quality`.
- **Protokol Paralel:** Hakim & Hana membangun shell + login memakai `VITE_USE_MOCKS=true`; Oscar membangun auth + DB seed + `server/domain/*`; Ridho membangun Groq client wrapper (`retry` + `fallback`) dan generator PDF dasar di atas `mockDeps` tanpa menunggu Oscar selesai!

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Bangun `AppShell` (Sidebar desktop `240px` + BottomNav mobile `64px` + safe area + `CopyOrderLinkButton` + `ResetDemoDialog`), komponen bersama `StatusBadge` (selalu ikon Lucide + teks, WCAG-safe) & `KpiRing` (`ProgressCircle` Chakra v3), `LoginPage` (`SoftGardenHeroCard`, `1-Click Demo Login`, tabs `Masuk` / `Daftar Toko Baru`), serta `src/router.tsx` dengan auth guard. | `src/components/layout/*`, `src/components/ui/{StatusBadge,KpiRing,Toaster}.tsx`, `src/pages/Login/*`, `src/router.tsx`, `src/api/hooks/auth.ts` | `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native`, `emil-design-eng` | `/login` responsif `375px`–`1440px` tanpa horizontal overflow; tidak ada teks putih di atas `#8EA66B`/`#D8A2A2`; target sentuh `>= 44px`; nol emoji ikon; copy Bahasa Indonesia alami; bekerja penuh di mode mock & siap switch live. |
| **Hana** | Bangun *reusable UI shells* & skeleton loading untuk workspace (`PageHeader`, `EmptyStateCard`, `ErrorBannerSoft` warna `#FFDCDC` + Retry), plus fondasi `AgentReasoningLogPanel` (Chakra `Timeline`/`Collapsible` + `motion/react` `AnimatePresence` + `staggerChildren: 0.08`) dengan fixture dari P0. | `src/components/ui/{PageHeader,EmptyStateCard,ErrorBannerSoft}.tsx`, `src/components/agent/AgentReasoningLogPanel.tsx`, `src/components/agent/LogStepItem.tsx` | `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting` | Panel Log mampu merender state `RUNNING`, `DONE`, `WARNING`, `LOCKED`, dan `FAILED` memakai fixture; hanya menganimasikan `transform` & `opacity`; monospace `JetBrains Mono` untuk durasi `ms` & JSON collapsible. |
| **Oscar** | Implementasi `server/db/seed.ts` (toko demo sintetis + template *auto-seed* reusable untuk toko baru + *reset* demo), `server/middleware/auth.ts` (JWT + `storeId` tenant guard ketat), `server/routes/auth.ts` (`/auth/demo`, `/auth/register`, `/auth/login`, `/auth/me`, `/demo/reset`), serta **seluruh `server/domain/*` murni** (`pricing.ts`, `inventoryWaste.ts`, `slotCheck.ts`, `budgetComposer.ts`) + unit test `tests/domain/*`. | `server/db/{seed,autoSeed}.ts`, `server/middleware/auth.ts`, `server/routes/auth.ts`, `server/domain/*`, `tests/domain/*` | `api-and-interface-design`, `code-review-and-quality` | Semua fungsi `server/domain/*` 100% pure (zero I/O, zero LLM); rumus wrapping `1.5/2.5/3.5`, pita `0.8/1.2/1.8`, fee `30%/70%`, overhead `Rp2.500`, `stems_per_pack`, min 2 bunga, dan `rounHana` teruji unit test; `password_hash` tidak pernah bocor di response; cross-tenant `store_id` test hijau. |
| **Ridho** | Bangun `server/agent/groqClient.ts` (env-driven `GROQ_MODEL_*`, timeout `15s`, auto-retry ke `GROQ_MODEL_FALLBACK` dengan `parallel_tool_calls: false`, JSON validation Zod, structured step telemetry), `server/agent/triage.ts` (Tahap 1 `ORDER_REQUEST` vs `FAQ_GREETING`), dan unit test memakai mock Groq SDK (`tests/agent/triage.test.ts`). | `server/agent/{groqClient,triage}.ts`, `tests/agent/triage.test.ts` | `api-and-interface-design`, `code-review-and-quality` | `triage.ts` membedakan sapaan/FAQ vs order request; fallback otomatis terpicu saat simulasi `429`/timeout/JSON invalid; durasi `ms` & nama model tercatat; unit test lulus 100% tanpa bergantung pada DB Oscar. |

- **Checkpoint P1:** Switch `VITE_USE_MOCKS=false` untuk auth: **TS-01 lulus** (1-Click Demo Login, Register Store B + auto-seed, cross-tenant `404`, Reset Demo aman); unit test `server/domain/*` & `triage.ts` hijau; build & `tsc` bersih.

---

### Phase 2 — Inventory, Katalog BOM & Public Store Order Link (25–26 Des 2026)
- **Sprint Goal:** Pembeli dapat mengirim pesanan bebas lewat `/order/:storeSlug` (muncul tanpa copy-paste), dan penjual dapat mengelola stok bahan pecahan (`0,5 lembar`), quick stock opname, serta katalog BOM di `/inventory`.
- **Coverage:** `FR-02`, `FR-03`, `UC1`, `UC3`, `TS-02`, `TS-03`.
- **Skills Phase Ini:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `code-review-and-quality`.
- **Protokol Paralel:** Hakim & Hana membangun `/order/:storeSlug` dan `/inventory` pakai mock hooks (lalu toggle live setelah endpoint Oscar merge); Oscar memakai no-op `OrderIntakeRunner` stub untuk `POST /public/stores/:slug/orders` (disambung ke `agent/` Ridho di P3) **serta memegang `server/services/mailer.ts` (Resend) & verifikasi domain email**; Ridho membangun `pdfInvoice.ts` + `imagekit.ts` independen (diberi sample order object).

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Bangun `/order/:storeSlug` (*mobile-first*, maks `560px`, `Lora` display heading, `CatalogHintCards`, `PublicOrderForm` dengan input `>= 16px` & label jelas, `OrderReceiptConfirmation` nomor referensi *"Sedang ditinjau penjual"*, dan halaman 404 slug tidak valid ramah). | `src/pages/PublicOrder/*`, `src/api/hooks/publicOrder.ts` | `design-taste-frontend`, `mobile-native`, `antislop`, `antislop-copywriting`, `emil-design-eng` | Responsif sempurna di `375px` & `1440px` tanpa horizontal scroll; validasi inline sebelum submit; slug invalid tampil 404 ramah; salinan link dari `AppShell` langsung bisa dibuka. |
| **Hana** | Bangun `/inventory` dengan *segmented tabs* (`Stok Bahan`, `Katalog Buket`, placeholder `Draf Restock AI` + badge angka), `MaterialsTable` (+ mobile card fallback), `QuickStockOpnameControl` (input desimal `0,5` + tombol `+`/`-` `>= 44px`), highlight `<= min_stock` pakai `StatusBadge`, form tambah/edit bahan & katalog dengan BOM. | `src/pages/Inventory/*`, `src/components/inventory/*`, `src/api/hooks/inventory.ts` | `design-taste-frontend`, `mobile-native`, `emil-design-eng`, `antislop`, `antislop-copywriting` | Nilai desimal `3.5` lembar tersimpan & tampil presisi (`tabular-nums`); badge `LOW_STOCK` selalu ikon + teks; tab `Stok Bahan` & `Katalog Buket` bekerja penuh di desktop & mobile; tidak ada aksi CRUD memotong/merusak stok lain. |
| **Oscar** | Bangun `server/middleware/rateLimit.ts`, `server/routes/materials.ts` (`GET/POST/PATCH` + `stockDelta` rounded `round2`), `server/routes/catalog.ts` (`GET/POST/PATCH` + validasi BOM), `server/routes/publicOrders.ts` (`GET /public/stores/:slug`, `POST /public/stores/:slug/orders` memanggil interface `OrderIntakeRunner` stub → return `201 PENDING_APPROVAL`), serta **`server/services/mailer.ts` (Resend dengan PDF Buffer + link ImageKit + isolated error status `SENT`/`FAILED`/`SKIPPED_NO_EMAIL`) & verifikasi domain Resend** *(dialihkan dari Ridho, 2026-12-23)*. | `server/middleware/rateLimit.ts`, `server/routes/{materials,catalog,publicOrders}.ts`, `server/services/mailer.ts`, `tests/routes/inventory.test.ts`, `tests/services/mailer.test.ts` | `api-and-interface-design`, `antislop-copywriting`, `code-review-and-quality` | Semua query difilter `eq(table.storeId, session.storeId)`; cross-tenant `PATCH /materials/:id` & `/catalog/:id` return `404`; desimal `3.5` akurat di Turso; `/public/stores/:slug/orders` tidak memotong stok & tahan rate limit dasar; kegagalan Resend tidak throw uncaught error & `RESEND_API_KEY` tidak pernah di-log. |
| **Ridho** | Bangun `server/services/pdfInvoice.ts` (`pdfkit` server-side → `Buffer` PDF Nota Soft Garden dengan `orderCode`, toko, tanggal ambil, item, kartu ucapan, total, status bayar) dan `server/services/imagekit.ts` (`client.files.upload({ file: await toFile(buffer, fileName), fileName })` + isolated error handling). | `server/services/{pdfInvoice,imagekit}.ts`, `tests/services/{pdfInvoice,imagekit}.test.ts` | `api-and-interface-design`, `antislop-copywriting`, `code-review-and-quality` | PDF sample dapat dihasilkan, terbaca rapi, tanpa emoji rusak di font `pdfkit`; kegagalan ImageKit **tidak** throw uncaught error (return structured status); `IMAGEKIT_PRIVATE_KEY` tidak pernah di-log. |

- **Checkpoint P2:** **TS-02 lulus** (stok `3.5` & opname `LOW_STOCK`) dan **TS-03 lulus** (public order slug valid/invalid, tampil di antrean `PENDING_APPROVAL` tanpa efek stok); sample PDF Nota berhasil di-generate & diverifikasi secara visual.

---

### Phase 3 — 3-Stage AI Agent Engine, Inbox Simulator & Live Reasoning Log (27–28 Des 2026)
- **Sprint Goal:** Pesan masuk dari paste DM/WA, **3 Preset Simulator**, webhook, maupun `/order/:storeSlug` berjalan melalui **3-stage Groq Multi-Model Routing** dengan **7 deterministic tools**, fallback otomatis, dan tampil hidup di **Live Agent Reasoning Log**.
- **Coverage:** `FR-04`, `FR-05`, `FR-06`, `FR-07`, `FR-08`, `UC4`, `UC5`, `TS-04`, `TS-05`, `TS-06`, `TS-07`, `TS-12`.
- **Skills Phase Ini:** `api-and-interface-design`, `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting`, `debugging-and-error-recovery`, `code-review-and-quality`.
- **Protokol Paralel:** Hana membangun halaman `/inbox` penuh dengan mock streaming/log response; Hakim membantu menyempurnakan error state global, copywriting 3 preset, dan hooks query cache invalidation; Oscar membangun `server/services/agentDeps.ts` (implementasi nyata `AgentToolDeps` terhubung ke Turso + `server/domain/*`); Ridho membangun `tools.ts`, `orchestrator.ts`, `composer.ts`, dan `POST /api/webhooks/chat-intake` memakai `mockDeps` dulu lalu swap ke `agentDeps` Oscar di checkpoint!

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Polish `src/api/client.ts` (error parser `{ ok: false, error }`, auto-redirect `401` ke `/login`, timeout handling + retry button support), buat utility format terpusat `src/utils/format.ts` (Rupiah, desimal `0,5 lembar`, tanggal Indonesia, durasi `ms`), dan mulai scaffold `src/pages/Ledger/` (SummaryMetricCards + empty state) agar P5 makin cepat. | `src/api/client.ts`, `src/utils/format.ts`, `src/pages/Ledger/SummaryMetricCards.tsx` | `design-taste-frontend`, `antislop`, `antislop-copywriting`, `api-and-interface-design` | Format Rupiah/desimal konsisten & `tabular-nums`; error `401`/`409`/`502` dipetakan ke pesan ramah Bahasa Indonesia; `SummaryMetricCards` siap menerima data live `/ledger/summary` di P5. |
| **Hana** | Bangun `/inbox` (desktop 2 kolom 45%/55%, mobile stacked): `ChatPasteForm` (validasi `< 5` karakter inline), `PresetSimulatorCards` (3 skenario sesuai PRD: *Custom Budget 80k*, *Paket 50k Full Crochet*, *Request Bunga Non-Katalog*), `IncomingOrderList` (sumber `PUBLIC_LINK`/`WEB_PASTE`/`SIMULATOR`/`WEBHOOK_N8N`), integrasikan `AgentReasoningLogPanel` + tombol `Tinjau & Setujui →`, plus banner `#FFDCDC` + Retry jika Groq `502`. | `src/pages/Inbox/*`, `src/api/hooks/inbox.ts` | `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting` | Ketiga preset & paste chat menampilkan animasi bertahap *Triage → Orchestrator Tools → Composer → PENDING_APPROVAL*; pesan FAQ menampilkan draf info tanpa kartu order palsu; zero blank screen saat simulasi `502`. |
| **Oscar** | Implementasi `server/services/agentDeps.ts` (adapter nyata `AgentToolDeps` yang menyambungkan Turso DB + fungsi murni `server/domain/*` — scoped `store_id`), plus simpan `orders` / `order_items` / `agent_runs` atomik untuk checkpoint `PENDING_APPROVAL`; sambungkan `publicOrders.ts` ke `OrderIntakeRunner` nyata. | `server/services/{agentDeps,orderIntake}.ts`, update kecil `server/routes/publicOrders.ts`, `tests/services/agentDeps.test.ts` | `api-and-interface-design`, `code-review-and-quality` | Tidak ada angka harga/HPP/stok yang dihitung LLM; `create_approval_checkpoint` menulis status `PENDING_APPROVAL` tanpa memotong stok/slot/ledger; `TS-07` (min 2 bunga & `4 stem/pack` Forget Me Not) lulus lewat `agentDeps`. |
| **Ridho** | Bangun `server/agent/tools.ts` (7 deterministic tool definitions & validators: `check_catalog_and_rules`, `compose_or_validate_bouquet`, `check_inventory_with_waste`, `find_material_substitution`, `check_craft_time_and_slots`, `create_approval_checkpoint`), `server/agent/orchestrator.ts` (Tahap 2 adaptive tool loop + fallback `openai/gpt-oss-120b` `parallel_tool_calls: false`), `server/agent/composer.ts` (Tahap 3 draf balasan DM/WA + ringkasan restock), `server/agent/runner.ts`, dan `server/routes/webhooks.ts` (`POST /api/webhooks/chat-intake` support JWT seller atau `x-webhook-secret`). | `server/agent/{tools,orchestrator,composer,runner}.ts`, `server/routes/webhooks.ts`, `tests/agent/orchestrator.test.ts` | `api-and-interface-design`, `antislop-copywriting`, `debugging-and-error-recovery`, `code-review-and-quality` | Pipeline 3-stage berjalan penuh di atas `mockDeps` & `agentDeps`; FAQ berhenti di `FAQ_CLOSED` tanpa baris `orders`; substitusi stok dipanggil otomatis saat stok kurang; simulasi error orchestrator memicu fallback & tercatat di `steps_log_json`; draf balasan Bahasa Indonesia natural. |

- **Checkpoint P3:** **TS-04, TS-05, TS-06, TS-07, dan TS-12 lulus** end-to-end; semua file `< 500` baris; latensi agen wajar (target `< 8–12s`) dengan indikator loading hidup.

---

### Phase 4 — HITL Approval Gate & Non-Catalog Lock (29 Des 2026)
- **Sprint Goal:** Penjual dapat meninjau seluruh detail keputusan di `/approvals`, melihat KPI ring + warning anomali, terkunci penuh pada item *non-catalog* (FE + BE `409`), membuka kunci dengan transisi halus, dan melakukan **Reject** tanpa efek samping.
- **Coverage:** `FR-09`, `UC6`, `TS-08`.
- **Skills Phase Ini:** `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting`, `api-and-interface-design`, `code-review-and-quality`.
- **Protokol Paralel:** Hana membangun penuh `/approvals` dengan mock state (termasuk toggle lock/unlock & edit mode); Hakim memoles navigasi badge jumlah `PENDING_APPROVAL` di `AppShell` + menyiapkan komponen `LedgerEntriesTable` & `ProductionSlotsPanel`; Oscar membangun validasi & domain helper untuk `overrideItems` / `nonCatalogPricing` / recalculate HPP deterministik pasca-edit penjual; Ridho membangun `GET /orders`, `GET /orders/:id`, `POST /orders/:id/reject`, dan guard `Non-Catalog Lock` (`409`).

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Tambahkan *live badge counter* `PENDING_APPROVAL` pada menu `Approval` di Sidebar & BottomNav, buat `LedgerEntriesTable` (desktop `Table.ScrollArea` + mobile card fallback) dan `ProductionSlotsPanel` (progress bar Sage/Rose `booked_bouquets`/`booked_minutes`). | `src/components/layout/{Sidebar,BottomNav}.tsx`, `src/pages/Ledger/{LedgerEntriesTable,ProductionSlotsPanel}.tsx` | `design-taste-frontend`, `mobile-native`, `antislop`, `antislop-copywriting` | Badge counter responsif & sinkron React Query invalidation; tabel & slot panel responsif di `375px` tanpa overflow; angka rata kanan `tabular-nums`. |
| **Hana** | Bangun `/approvals`: `PendingQueueList`, `KpiRingsBar` (3 `ProgressCircle`: Margin %, Kesiapan Stok, Sisa Slot), `DecisionCard` (pesan asli vs racikan AI, wrapping `0,5 lembar` + buffer, HPP 30%/70% + overhead, warnings `#FFF9D6`/`#FFDCDC`), `NonCatalogPricingBox` (wajib harga jual, estimasi modal, `craft_minutes`), `ReplyDraftEditor` + field email pembeli + salin draf, `EditOrderDialog`, `RejectReasonDialog`, dan `StickyActionBar` mobile. | `src/pages/Approvals/*`, `src/components/approvals/*`, `src/api/hooks/approvals.ts` | `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `antislop`, `antislop-copywriting` | Tombol `Approve` & `Edit & Approve` *disabled* saat ada item non-katalog belum diberi harga; transisi `#FFDCDC` → `#EDF2E4` + *spring* Motion halus saat kunci terbuka; `StickyActionBar` nyaman di `375px` + `44px` tap target; `Reject` meminta alasan via `Dialog`. |
| **Oscar** | Buat `server/domain/approvalGuard.ts` (pure validator: cek `status === 'PENDING_APPROVAL'`, cek **Non-Catalog Lock**, hitung ulang HPP/profit/wrapping/slot deterministik saat `Edit & Approve`), plus unit test `tests/domain/approvalGuard.test.ts`. | `server/domain/approvalGuard.ts`, `tests/domain/approvalGuard.test.ts` | `api-and-interface-design`, `code-review-and-quality` | Fungsi murni mengembalikan structured error `NON_CATALOG_LOCKED` / `INVALID_STATUS` / `INSUFFICIENT_STOCK`; perubahan harga/komposisi selalu menghitung ulang HPP & margin deterministik; unit test 100% pass. |
| **Ridho** | Bangun `server/routes/orders.ts` untuk `GET /api/orders` (`?status=&limit=`), `GET /api/orders/:id` (lengkap `{ order, items, agentRun, slotStatus }`, cross-tenant `404`), dan `POST /api/orders/:id/reject` (`409` jika bukan `PENDING_APPROVAL`, zero side-effect stok/slot/ledger); siapkan stub endpoint `POST /api/orders/:id/approve` yang **sudah** menegakkan `Non-Catalog Lock` (`409 Conflict`). | `server/routes/orders.ts`, `tests/routes/ordersLock.test.ts` | `api-and-interface-design`, `code-review-and-quality` | `POST /orders/:id/approve` tanpa `nonCatalogPricing` return `409 Conflict`; `POST /orders/:id/reject` mengubah status ke `REJECTED` tanpa menyentuh `materials`/`production_slots`/`ledger_entries`; cross-tenant ID return `404`. |

- **Checkpoint P4:** **TS-08 lulus** baik di UI (tombol terkunci + buka kunci Motion) maupun backend (`409 Conflict` saat dipaksa via curl/test); Reject bersih tanpa efek samping.

---

### Phase 5 — Atomic Post-Approval, Ledger, Nota PDF, Email & Proactive Restock (30–31 Des 2026)
- **Sprint Goal:** Menyetujui pesanan mengeksekusi transaksi DB atomik (stok, slot, ledger), mengunggah Nota PDF ke ImageKit (dengan fallback stream), mengirim email Resend terisolasi, dan otomatis memunculkan **Draf Restock HITL ke-2** jika stok `<= min_stock`.
- **Coverage:** `FR-10`, `FR-11`, `FR-12`, `UC7`, `UC8`, `UC9`, `TS-09`, `TS-10`, `TS-11`.
- **Skills Phase Ini:** `api-and-interface-design`, `debugging-and-error-recovery`, `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native`, `code-review-and-quality`.
- **Protokol Paralel:** Hakim menyelesaikan halaman `/ledger` (wiring ke `/ledger/summary` + unduh PDF + tombol retry email); Hana menyelesaikan `RestockDraftsPanel` di `/inventory` + toast/banner PDF & email status di `/approvals`; Oscar menyelesaikan transaksi atomik `orderCommit.ts` + `restockCommit.ts` + `GET /api/ledger/summary` + `server/services/mailer.ts` (Resend); Ridho menyambungkan `pdfInvoice.ts` + `imagekit.ts` + `mailer.ts` (milik Oscar) ke `POST /orders/:id/approve`, `GET /orders/:id/invoice.pdf`, `POST /orders/:id/resend-email`, dan `/api/restock-drafts/*`.

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Rakit penuh `LedgerPage` (4 kartu KPI, `LedgerEntriesTable`, `ProductionSlotsPanel`, status bayar `UNPAID`/`DP`/`PAID`, status email `SENT`/`FAILED`/`SKIPPED_NO_EMAIL`, tombol `Unduh Nota PDF` & `Kirim Ulang Email`), buat `src/api/hooks/ledger.ts` dengan cache invalidation lintas modul. | `src/pages/Ledger/LedgerPage.tsx`, `src/api/hooks/ledger.ts` | `design-taste-frontend`, `antislop`, `antislop-copywriting`, `mobile-native` | Seluruh angka `REVENUE`, `COGS_HPP`, `RESTOCK_EXPENSE`, & Laba Bersih sinkron dengan `/ledger/summary`; tombol unduh PDF & retry email tampil sesuai state; responsif `375px`–`1440px`. |
| **Hana** | Bangun `RestockDraftsPanel` pada tab `Draf Restock AI` di `/inventory` (edit jumlah beli, estimasi biaya, tombol `Setujui Restock` / `Tolak`, badge angka tab); sambungkan UI pasca-approve di `/approvals` (toast sukses, link unduh PDF, indicator email `SENT`/`FAILED` + tombol `Kirim Ulang` + `Salin Draf`, disable button anti double-submit). | `src/components/inventory/RestockDraftsPanel.tsx`, `src/api/hooks/restock.ts`, update integrasi `src/pages/Approvals/*` | `design-taste-frontend`, `emil-design-eng`, `antislop`, `antislop-copywriting`, `mobile-native` | Double-click `Approve` dicegah (loading + disabled); jika email gagal UI tetap menunjukkan order `CONFIRMED` + tombol Retry & Salin; approve/reject restock langsung refresh stok `/inventory` & `/ledger`. |
| **Oscar** | Implementasi `server/services/orderCommit.ts` (satu `db.transaction`: update order `CONFIRMED`, guarded update `status = 'PENDING_APPROVAL'` anti double-submit, potong `materials.stock_qty` dengan `rounHana`, tambah `production_slots`, insert `REVENUE` + `COGS_HPP`, deteksi bahan `<= min_stock`), `server/services/restockCommit.ts` (transaksi atomik approve restock + `RESTOCK_EXPENSE`), dan `server/routes/ledger.ts` (`GET /api/ledger/summary`). | `server/services/{orderCommit,restockCommit}.ts`, `server/routes/ledger.ts`, `tests/services/atomicCommit.test.ts` | `api-and-interface-design`, `debugging-and-error-recovery`, `code-review-and-quality` | Rollback penuh terbukti jika stok kurang/gagal tulis ledger; panggilan `approve` konkuren hanya 1 yang sukses (`200`) & lainnya `409`; `ledger/summary` menghitung akurat & scoped `store_id`. |
| **Ridho** | Wire `POST /api/orders/:id/approve` (panggil `orderCommit` → jika ada bahan menipis jalankan Tahap 3 composer + insert `restock_drafts` → generate PDF → upload ImageKit dengan fallback lokal → kirim email Resend terisolasi), `GET /api/orders/:id/invoice.pdf` (redirect CDN / stream fallback), `POST /api/orders/:id/resend-email`, dan `server/routes/restock.ts` (`GET /restock-drafts`, `POST /:id/approve`, `POST /:id/reject`). | `server/routes/{orders,restock}.ts`, `tests/integration/postApproval.test.ts` | `api-and-interface-design`, `debugging-and-error-recovery`, `code-review-and-quality` | Kegagalan ImageKit tidak memblokir unduh PDF (fallback stream jalan); kegagalan Resend menjaga order `CONFIRMED` & set `email_status = 'FAILED'`; restock draft **tidak** mengubah stok/ledger sebelum di-approve. |

- **Checkpoint P5 (Circuit Breaker Gate — 1 Jan paling lambat):** **TS-09, TS-10, dan TS-11 lulus** end-to-end; seluruh 5 pilar Must-Have (`FR-01`–`FR-12`) selesai terintegrasi.

---

### Phase 6 — Production Deployment, QA `TS-01`–`TS-12` & Polish (1–3 Jan 2027)
- **Sprint Goal:** Aplikasi *live* di Vercel produksi (*same-origin*), seluruh `TS-01`–`TS-12` lulus di desktop & mobile, audit aksesibilitas/performa/kualitas kode hijau, dan fitur *Should-Have* dikerjakan **hanya jika semua Must-Have 100% stabil**.
- **Coverage:** `NFR-01`–`NFR-14`, `TS-01`–`TS-12`, `05-design.md` §7 checklist.
- **Skills Phase Ini:** `debugging-and-error-recovery`, `code-review-and-quality`, `mobile-native`, `emil-design-eng`, `antislop`, `design-taste-frontend`.
- **Protokol Paralel:** Setiap orang menguji lintas-track (*bug bash* bersama) sambil memperbaiki defect di area file ownership masing-masing secara paralel.

| Orang | Tugas Paralel | File Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Responsive & mobile-native audit halaman Hakim (`/login`, `/order/:storeSlug`, `/ledger`, `AppShell`) pada `375px`, `768px`, `1024px`, `1440px`; audit WCAG AA kontras teks (termasuk verifikasi aktual `#4E5649`!) & fokus keyboard `focusRing` `#4A5A35`; fix defect Hakim. *(Opsional Should-Have: filter status bayar `UNPAID`/`DP`/`PAID` di `/ledger`).* | Area Hakim | `mobile-native`, `design-taste-frontend`, `antislop`, `debugging-and-error-recovery` | Nol horizontal overflow di 4 breakpoint; input mobile `>= 16px`, tombol `>= 44px`, safe area BottomNav benar; kontras semua teks `>= 4.5:1`; semua bug Hakim selesai. |
| **Hana** | Responsive, Motion & mobile-native audit halaman Hana (`/inbox`, `/approvals`, `/inventory`) pada `375px`–`1440px`; cek `<MotionConfig reducedMotion="user">` & animasi hanya `transform`/`opacity`; cek nol emoji UI & seluruh badge ikon+teks; fix defect Hana. *(Opsional Should-Have: form kapasitas tanggal khusus di `/inventory` atau `/ledger`).* | Area Hana | `emil-design-eng`, `mobile-native`, `antislop`, `debugging-and-error-recovery` | Semua animasi mulus & berhenti menghormati `prefers-reduced-motion`; `StickyActionBar` & `QuickStockOpnameControl` nyaman disentuh di ponsel; nol console error/warning; semua bug Hana selesai. |
| **Oscar** | Deploy produksi Vercel (terpadu Vite + `/api/index.ts`), konfigurasi seluruh `.env` produksi, **verifikasi domain Resend & uji kirim Nota PDF ke email eksternal nyata**, verifikasi Turso prod + seed data demo sintetis + **Reset Data Demo**, audit keamanan (`store_id`, `password_hash`, CORS, no secrets in bundle) & modularitas (`< 500` baris/file). | Vercel/Turso prod config, `server/` audit fixes | `debugging-and-error-recovery`, `code-review-and-quality` | URL live Vercel aktif & stabil; `/api/health` = `200`; email Nota PDF terbukti masuk ke inbox eksternal nyata (atau fallback terdokumentasi + disetujui tim); cold-start & timeout aman; tidak ada file `> 500` baris atau kebocoran secret; semua bug Oscar selesai. |
| **Ridho** | Eksekusi & dokumentasi lengkap **`TS-01`–`TS-12`** di URL produksi (desktop + mobile nyata), uji fallback Groq (`TS-12`) & timeout serverless Vercel; fix defect Ridho. *(Opsional Should-Have: template `/workflows/*.json` konektor n8n WA).* | `tests/qa/results.md`, area Ridho, `workflows/*` (opsional) | `debugging-and-error-recovery`, `code-review-and-quality` | 12/12 skenario `TS-01`–`TS-12` berstatus PASS dengan bukti uji (koordinasi bukti email eksternal bersama Oscar); semua bug P0/P1 closed. |

- **Checkpoint P6:** URL live produksi terverifikasi; 12/12 `TS` PASS; zero P0/P1 bugs; `npx tsc --noEmit && npm run build` hijau.

---

### Phase 7 — Code Freeze, Submission Preliminary & Final Prep (4–6 Jan 2027; + 7–17 Jan Final)
- **Sprint Goal:** Menyerahkan seluruh 6 output wajib Preliminary Tech League 2026 tepat waktu sebelum **6 Januari 2027 (23.59 WIB)** dalam kondisi repositori publik rapi, 100% data sintetis, dan *code ownership* merata untuk Q&A Final.
- **Coverage:** Checklist `SETUP.md` §8 & `project-context.md` §1b.
- **Skills Phase Ini:** `antislop-copywriting`, `antislop`, `code-review-and-quality`, `debugging-and-error-recovery`, `planning-and-task-breakdown`.
- **Protokol Paralel:** Keempat output wajib (Repo/README, Video Demo, Proposal Teknis, Poster + Orisinalitas) dikerjakan serentak tanpa saling menunggu (memakai URL live hasil P6!).

| Orang | Tugas Paralel | Output Owned | Skills | Individual Definition of Done (DoD) |
|---|---|---|---|---|
| **Hakim** | Desain **Poster Karya 4:5 (1080×1350 px)** dengan arah visual Soft Garden + **QR Code preview langsung** (mengarah ke URL live tanpa login / `/order/:slugDemo` atau `/login` dengan 1-Click Demo), plus ambil 3–6 screenshot resolusi tinggi (desktop & mobile) untuk lampiran Proposal. | `docs/submission/poster-4x5.png` (atau link desain) + folder screenshot sintetis | `antislop`, `antislop-copywriting`, `design-taste-frontend` | Poster 1080×1350 px tajam, kontras terbaca, QR code diuji scan di 2 HP berbeda langsung membuka URL live; screenshot 100% data sintetis. |
| **Hana** | Rekam & edit **Video Demonstrasi *one-take*** (durasi **90 detik – 3 menit**, min. **720p**, tanpa potongan): alur `/order/:slug` → `/inbox` preset + Live Log → Non-Catalog Lock → Edit/Approve → Nota PDF + Email → Restock HITL ke-2 → `/ledger` + Reset Demo. | Script narasi + file video demo | `antislop-copywriting` | Durasi 90–180 detik, resolusi >= 720p, audio jelas, *one-take* tanpa cut, menunjukkan aksi nyata AI + HITL + PDF/email secara utuh, 100% data sintetis. |
| **Oscar** | Audit final repositori publik (`git log` bebas `.env`/token/PII), finalisasi **`README.md` 9 bagian wajib** (setup, arsitektur, lisensi dependensi, demo credentials, deklarasi AI tools, masa aktif live deployment hingga 19 Jan 2027), tag `v1.0.0-prelim` (Code Freeze), dan pastikan Vercel uptime siap sampai 19 Jan. | `README.md`, `LICENSE`/dependency attribution, git release tag | `code-review-and-quality`, `antislop-copywriting` | Repo GitHub berstatus publik & lolos secret scan; `README.md` memuat 9 bagian wajib + deklarasi AI lengkap; **push hanya setelah konfirmasi eksplisit manusia**; URL live tetap sehat. |
| **Ridho** | Finalisasi **Proposal Teknis PDF** (maks. **10 halaman isi**, **1 hal Daftar Pustaka IEEE**, **5 hal Lampiran 3–6 screenshot** — termasuk jujur mencantumkan ukuran sampel P1 `n = 1` + data sekunder resmi UMKM bila tersedia, plus wawancara tambahan bila ada) dan **Surat Pernyataan Orisinalitas** (mencantumkan deklarasi penggunaan alat bantu AI). | Proposal PDF, Surat Orisinalitas PDF, draft *cheat-sheet* Q&A Final (code ownership) | `antislop-copywriting`, `planning-and-task-breakdown` | Batas halaman sesuai rubrik (10 + 1 + 5); sitasi IEEE rapi; deklarasi alat AI dicantumkan di Proposal & Surat Orisinalitas; tidak ada data pribadi asli. |

- **Checkpoint P7 (Final Preliminary Gate — 6 Jan 2027):** Semua 6 output wajib diverifikasi ulang oleh 4 orang; URL live aktif & QR Poster teruji; **Code Freeze** terkunci.
- **Lanjutan (Jika Lolos 11 Jan → Final 17 Jan):** Sprint mini 5 hari memakai pola yang sama untuk **Pitch Deck (deadline 16 Jan)**, *dress rehearsal* Zoom (10 menit presentasi/demo + 10 menit Q&A), dan *cross-walkthrough* kode agar keempat anggota menguasai seluruh layer (bobot 25% *Code Ownership*).

---

## 5. Risiko & Mitigasi

| Risiko | Impact | Probabilitas | Mitigasi & Pemilik |
|---|---|---|---|
| **Verifikasi domain Resend belum selesai** (sandbox hanya kirim ke email pemilik akun) | High | High | **Oscar (`D3`)** memegang implementasi `mailer.ts` & verifikasi domain Resend *(dialihkan dari Ridho, 2026-12-23)*. Selama belum terverifikasi, tetap sediakan fallback unduh PDF stream + salin draf balasan DM/WA. |
| **Rate limit / timeout Groq atau JSON tool-call rusak** | High | Medium | Ridho implementasi timeout `15s`, auto-retry ke `GROQ_MODEL_FALLBACK` (`openai/gpt-oss-120b`, `parallel_tool_calls: false`), Zod validation, dan UI fallback `#FFDCDC` + Retry (`TS-12`). |
| **Batas timeout Vercel Function pada `POST /orders/:id/approve`** (DB + Groq Tahap 3 + PDF + ImageKit + Resend) | High | Medium | Gunakan model cepat `llama-3.1-8b-instant` untuk Tahap 3; jalankan upload ImageKit & email dalam `try/catch` terisolasi; monitor durasi saat P6. |
| **Floating-point drift SQLite `REAL` pada stok pecahan** | Medium | High | Semua operasi tambah/kurang stok melalui helper `rounHana` di `server/domain/inventoryWaste.ts` (Oscar). |
| **Merge conflict antar 4 developer paralel** | Medium | Medium | Kepemilikan file eksklusif per orang (Tabel §1), kontrak `shared/` dikunci di P0, dan PR kecil harian `< 300` baris. |
| **Overrun waktu / fitur *Should-Have* memakan Must-Have** | High | Medium | Terapkan **Circuit Breaker 1 Jan 2027**: bekukan `n8n`/kalender khusus/CSV jika 5 pilar Must-Have belum hijau penuh. |
| **Kebocoran secret / data pribadi asli di repo publik** | High | Low | Tambahkan `.gitignore` di P0; secret scan sebelum setiap release; 100% data sintetis; **no auto `git push`**. |
| **Bukti riset Discovery masih `n = 1` (P1)** | Medium | High | Ridho melengkapi data sekunder resmi UMKM Indonesia (atau 2–4 wawancara singkat paralel bila memungkinkan) dan jujur mencantumkan limitasi sampel di Proposal. |

---

## 6. Inkonsistensi Dokumen & Open Questions (Untuk Diselesaikan di P0)

Hasil audit lintas seluruh `.md` yang perlu disepakati tim (maks. 15 menit saat Kickoff P0):

1. **Stack mismatch lama di `docs/03-scope.md`:** Beberapa paragraf masih menyebut `OpenRouter`, `gemini-2.5-flash`, `PostgreSQL`, `Prisma`, dan `Decimal`. **Acuan terkunci:** `AGENTS.md`, `06-spec.md`, `07-vibe-rules.md`, dan `project-context.md` → **Groq API + Turso (libSQL) + Drizzle ORM (`REAL` + `rounHana`)**.
2. **Path domain di `docs/06-spec.md` §11.1:** Tertulis `apps/api/src/domain/` padahal §10.3 & `AGENTS.md` mengunci **`server/domain/`** (single repo).
3. **Font token di `docs/05-design.md` §2.4 vs `theme.ts`:** `05-design.md` memakai `var(--font-lora)` sementara file `theme.ts` terverifikasi memakai nama font langsung (`'Lora', Georgia, serif`, dll.). Gunakan **`theme.ts`**.
4. **Generator PDF:** `06-spec.md` menyebut `pdfkit` atau `@react-pdf/renderer`; `SETUP.md` mengunci **`pdfkit`**. Gunakan **`pdfkit`**.
5. **Prefix kode pesanan:** `05-design.md` §3.1 masih menampilkan contoh `BLM-20261221-01` (sisa nama *Bloom Copilot*). **Tanya tim:** ganti ke **`ARP-`** (*Arumpuspa*)?
6. **Typo referensi FR di `docs/04-prd.md` §3:** Tertulis `(FR-01 s.d. FR-14)`, padahal FR aktual adalah **`FR-01`–`FR-12`**.
7. **Jumlah anggota tim:** Dokumen asli menulis 3 developer; rencana ini sudah disesuaikan untuk **4 developer paralel**.
8. **Kontras `fg.muted` (`#4E5649`):** Ditandai `[ASUMSI]` di `05-design.md` §2.2 — wajib diverifikasi terprogram di P6.
9. **Foto katalog MVP (`POST /uploads/sign`):** Konfirmasi apakah upload foto ke ImageKit diperlukan di MVP atau cukup input URL gambar opsional.
10. **Pilihan email produksi:** Resend dengan domain kustom terverifikasi vs fallback SMTP sementara selama menunggu verifikasi DNS.
11. **File `.gitignore`:** Belum ada di root repo — **wajib** jadi commit pertama Oscar di P0 sebelum `npm install` atau membuat `.env`.
12. **Folder `handoff/` di `07-vibe-rules.md` / `SETUP.md`:** File (`AGENTS.md`, `SETUP.md`, `schema.sql`, `theme.ts`) sudah ada di root repo.

---

## 7. Ringkasan Urutan Phase (Roadmap Singkat)

```mermaid
flowchart LR
    P0["P0: Sprint Zero (22 Des)"] --> P1["P1: Auth & UI Shell (23-24 Des)"]
    P1 --> P2["P2: Inventory & Order Link (25-26 Des)"]
    P2 --> P3["P3: AI Agent & Inbox Log (27-28 Des)"]
    P3 --> P4["P4: HITL Approvals & Lock (29 Des)"]
    P4 --> P5["P5: Ledger, PDF, Email & Restock (30-31 Des)"]
    P5 --> P6["P6: Deploy & QA TS-01..12 (1-3 Jan)"]
    P6 --> P7["P7: Freeze & Submission (4-6 Jan)"]
```

*(Catatan: Dalam setiap phase, keempat orang `Hakim`–`Ridho` selalu bekerja paralel memakai kontrak & mock/stub — tidak ada satu orang pun yang menunggu orang lain selesai untuk mulai bekerja.)*
