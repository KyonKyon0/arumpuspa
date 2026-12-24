# Audit Algoritma Full-Stack (Backend + Frontend) — Arumpuspa

> **Tanggal Audit:** 2026-12-24  
> **Commit:** `36efaed` (`origin/main`)  
> **Acuan Kontrak:** [BACKEND-ALGORITHMS.md](./BACKEND-ALGORITHMS.md)  
> **Cakupan 100%:** **`47` file Backend** (`server/`) + **`86` file Frontend** (`src/`) = **`133` file TypeScript/TSX**

---

## 1. Ringkasan Eksekutif

| Metrik Audit | Backend (`server/`) | Frontend (`src/`) | Status |
|---|---|---|---|
| Total file diaudit | **47** | **86** | **PASS** |
| File `>= 500` baris (`AGENTS.md` §3.1) | **0** *(tertinggi: `tursoOrdersStore.ts` `473`, `tools.ts` `468`)* | **0** *(tertinggi: `CatalogHintCards.tsx` `467`, `ApprovalsPage.tsx` `459`)* | **PASS** |
| `hashSync` / `compareSync` | **0** | N/A | **PASS** |
| `[...arr].sort()[0]` | **0** | **0** | **PASS** |
| `.find()` / `.some()` / `.includes()` di dalam loop | **0** | **0** | **PASS** |
| `SELECT *` / `LIKE '%...'` | **0** | N/A | **PASS** |
| `SELECT` N+1 di dalam loop | **0** *(batch `inArray`/`IN (...)`)* | N/A | **PASS** |
| External I/O di dalam DB transaction | **0** | N/A | **PASS** |
| Sequential `UPDATE` di dalam `tx` loop | **2** (`orderCommit.ts`, `restockCommit.ts`) | N/A | **WARN** |
| Top-level `.filter()` tanpa `useMemo` | N/A | **11 panggilan** *(7 di halaman aktif, 4 di mock)* | **INFO** |

---

## 2. Audit Backend — Oscar (`D3`)

| Modul / File | Algoritma & Struktur Data | Waktu | Ruang | Status |
|---|---|---|---|---|
| `server/domain/inventoryWaste.ts` | Aritmatika & lookup `Record<BouquetSize, number>` (`round2`, `ceilHalf`) | $O(1)$ | $O(1)$ | **PASS** |
| `server/domain/pricing.ts` | Aritmatika `INTEGER` (split `30%/70%` + overhead `Rp2.500`) | $O(1)$ | $O(1)$ | **PASS** |
| `server/domain/slotCheck.ts` | Guard clauses kapasitas buket & menit | $O(1)$ | $O(1)$ | **PASS** |
| `server/domain/budgetComposer.ts` | Sort 1x → greedy `Map` → top-up single-pass `reduce` | $O(c \log c)$ / $O(c)$ | $O(c)$ | **PASS** |
| `server/domain/approvalGuard.ts` | `Map` `nonCatalogPricing` + 1 pass validasi `items` | $O(n + p)$ | $O(p)$ | **PASS** |
| `server/db/autoSeed.ts` | Guard `LIMIT 1` + batch `INSERT` (`onConflictDoNothing`) | $O(d)$ | $O(d)$ | **PASS** |
| `server/db/seed.ts` | `bcrypt.hash` async + 1 transaksi hapus scoped `store_id` | $O(2^W + R_{\text{store}})$ | $O(d)$ | **PASS** |
| `server/middleware/auth.ts` | HS256 JWT sign/verify, `storeId` strictly dari claim | $O(k)$ | $O(k)$ | **PASS** |
| `server/middleware/rateLimit.ts` | Fixed-window `Map` $O(1)$ dengan lazy eviction (`> 2.000` key) | $O(1)$ | $O(I_{\text{ip}})$ | **PASS** |
| `server/routes/auth.ts` | B-Tree `UNIQUE` lookup + async `bcrypt.hash/compare` | $O(2^W + \log U)$ | $O(1)$ | **PASS** |
| `server/routes/materials.ts` | Scoped `store_id`, `round2` pada `stockDelta` | $O(\log R)$ | $O(m)$ | **PASS** |
| `server/routes/catalog.ts` | Validasi kepemilikan BOM via single batch `inArray` | $O(\log R + b)$ | $O(b)$ | **PASS** |
| `server/routes/ledger.ts` | `Promise.all` parallel read (`entries` + `slots`), `LIMIT 200` | $O(\max(\log R) + n)$ | $O(n)$ | **PASS** |
| `server/routes/publicOrders.ts` | Rate limit + AI pipeline HITL + fallback `PENDING_APPROVAL` atomik | $O(\log S)$ + LLM | $O(1)$ | **PASS** |
| `server/services/agentDeps.ts` | `Promise.all` preload, `Map` BOM/katalog, zero mutasi stok | $O(n \cdot b + c + m)$ | $O(c + m)$ | **PASS** |
| `server/services/mailer.ts` | Escape HTML + 1 HTTP call Resend terisolasi (`try/catch`) | $O(k)$ + 1 RTT | $O(B_{\text{pdf}})$ | **PASS** |
| `server/services/orderCommit.ts` | `transaction("write")` (`BEGIN IMMEDIATE`), `Map` BOM + batch `IN (...)`, guarded `UPDATE` | $O(n \cdot b)$ CPU, **$O(m)$ write RTT** | $O(m)$ | **WARN** |
| `server/services/restockCommit.ts` | `transaction("write")` (`BEGIN IMMEDIATE`), batch `IN (...)` + `Map`, guarded `UPDATE` | $O(n)$ CPU, **$O(n)$ write RTT** | $O(n)$ | **WARN** |

---

## 3. Audit Backend — Ridho (`D4`) & Integrasi (`36efaed`)

| Modul / File | Algoritma & Struktur Data | Waktu | Ruang | Status |
|---|---|---|---|---|
| `server/agent/groqClient.ts` | Retry + fallback model (`timeout 15s`), classifier error $O(1)$, zero secret log | $O(k)$ + 1–2 RTT | $O(k)$ | **PASS** |
| `server/agent/triage.ts` | 1 LLM call JSON mode + Zod + auto-fallback | $O(k)$ + 1 RTT | $O(k)$ | **PASS** |
| `server/agent/orchestrator.ts` | `Promise.all` preload, cap `MAX_TOOL_ITERATIONS = 4` | $O(c + I \cdot T)$ | $O(c + I \cdot T)$ | **INFO** |
| `server/agent/composer.ts` | Filter `BUYER_FACING_WARNING_CODES` (`Set` $O(1)$) + 1 LLM call + fallback statis | $O(w)$ + 1 RTT | $O(w)$ | **PASS** |
| `server/agent/runner.ts` | Pipeline linear Triage → Orchestrator → Composer → Checkpoint HITL | $O(1)$ overhead + LLM | $O(I \cdot T)$ | **PASS** |
| `server/agent/tools.ts` | 6 tool deterministik ber-skema Zod (`468` baris) | $O(n + m)$ | $O(m)$ | **PASS** |
| `server/routes/uploads.ts` | `Set` `O(1)` (`ALLOWED_MIME_TYPES`), `Record` `O(1)`, cap `5 MB`, folder scoped `storeId` | $O(k)$ + 1 RTT | $O(B_{\text{img}})$ | **PASS** |
| `server/routes/webhooks.ts` | `crypto.timingSafeEqual` (`x-webhook-secret`) atau JWT seller | $O(k)$ | $O(k)$ | **PASS** |
| `server/routes/orders.ts` | Guard `storeId`, `validateApprovalGate` (`Map`), delegasi port | $O(n + p)$ | $O(n + p)$ | **PASS** |
| `server/routes/restock.ts` | Guard `storeId`, terima `{ items }` & `{ adjustedItems }` | $O(n)$ | $O(n)$ | **PASS** |
| `server/services/imagekit.ts` | Validasi buffer + sanitasi path + 1 upload API terisolasi | $O(k)$ + 1 RTT | $O(B_{\text{pdf}})$ | **PASS** |
| `server/services/pdfInvoice.ts` | Linear render item list + QR matrix ADR-002 (`pdfkit`) | $O(n + q^2)$ | $O(B_{\text{pdf}})$ | **PASS** |
| `server/services/postApproval.ts` | Sekuensial PDF → ImageKit → Resend → optional restock summary | $O(n + m_{\text{low}})$ + 2–3 RTT | $O(B_{\text{pdf}})$ | **INFO** |
| `server/services/paymentToken.ts` | HMAC-SHA256 + `crypto.timingSafeEqual` | $O(k)$ | $O(k)$ | **PASS** |
| `server/routes/publicPayment.ts` | `Set` `O(1)` (`PAYABLE_STATUSES`), HMAC check, rate limit, idempotent `PAID` | $O(\log O + k)$ | $O(1)$ | **PASS** |
| `server/services/tursoOrdersStore.ts` | `Promise.all` parallel loaders, batch `inArray`, `Map` $O(1)$, `LIMIT 100` (`473` baris) | $O(\max(\log R) + n)$ | $O(n)$ | **PASS** |
| `server/services/tursoRestockStore.ts` | `Promise.all` readback pasca-commit + strict `store_id` | $O(\log R + n)$ | $O(n)$ | **PASS** |

---

## 4. Audit Frontend (`src/`, 86 File) — Hakim (`D1`) & Hana (`D2`)

- **Kompleksitas & Render Hygiene:**
  - `0` file `>= 500` baris (tertinggi: `CatalogHintCards.tsx` `467`, `ApprovalsPage.tsx` `459`, `PublicCartPage.tsx` `449`, `LedgerEntriesTable.tsx` `441`).
  - `0` nested `.find()`, `.some()`, `.includes()`, atau `[...arr].sort()[0]` pada seluruh 86 file.
  - **`useMemo`:** saat ini dipakai di `4` tempat. Ada **`7` top-level `.filter()`** pada komponen aktif yang belum dibungkus `useMemo`:
    - `src/components/approvals/NonCatalogPricingBox.tsx:25`
    - `src/pages/Inventory/InventoryPage.tsx:65`, `:69`
    - `src/pages/PublicOrder/CatalogHintCards.tsx:77`, `:79`, `:80`
    - `src/pages/PublicOrder/PublicCartPage.tsx:60`
  - **Evaluasi dampak:** Untuk skala katalog UMKM (`< 100` item), `.filter()` linear hanya butuh `< 0.05 ms` — **bukan bottleneck nyata** (sesuai Hard Gate #5 *No Premature Micro-Optimization*), tapi layak dibungkus `useMemo` jika jumlah item tumbuh `> 500`.
- **Bundle & Code Splitting:**
  - Halaman admin & payment sudah **lazy-loaded** di `src/router.tsx` (chunk `InboxPage` `10 kB`, `LoginPage` `24 kB`, `LedgerPage` `30 kB`, `InventoryPage` `33 kB`, `PublicPaymentPage` `35 kB`, `ApprovalsPage` `56 kB`).
  - Entry chunk `index-*.js` (`~943 kB` raw / `~273 kB` gzip) berisi Chakra UI v3 + Motion + React; aman untuk web app modern, bisa dipecah lewat `manualChunks` di `vite.config.ts` bila ingin menurunkan warning Vite.

---

## 5. Prioritas Rekomendasi Optimasi Nyata

1. **`[WARN]` Batch `UPDATE` dalam transaksi (`orderCommit.ts:240` & `restockCommit.ts:118` — Oscar):**
   - Ubah loop `await tx.execute("UPDATE ...")` menjadi `tx.batch()` atau single `CASE id WHEN ? THEN ? END` agar waktu pegang *write lock* di Turso remote selalu **`1 RTT`** berapa pun jumlah item.
2. **`[INFO]` Paralelisasi read-only tool calls (`orchestrator.ts` — Ridho):**
   - Jalankan tool *read-only* dalam 1 iterasi secara paralel via `Promise.all` untuk memangkas latensi Groq/DB.
3. **`[INFO]` Pantauan ukuran file (`< 500` baris):**
   - Pecah menjadi helper sebelum menambah logika besar di: `tursoOrdersStore.ts` (`473`), `agent/tools.ts` (`468`), `CatalogHintCards.tsx` (`467`), `ApprovalsPage.tsx` (`459`).
4. **`[INFO]` `useMemo` opsional di Frontend:**
   - Bungkus `.filter()` di `CatalogHintCards.tsx` & `InventoryPage.tsx` bila katalog tumbuh besar (`> 500` item).
5. **`[INFO]` Verifikasi runtime berikutnya (belum dijalankan di audit statis):**
   - Jalankan `EXPLAIN QUERY PLAN` di Turso untuk query utama `orders`, `ledger_entries`, dan `production_slots` saat QA `P6`.
