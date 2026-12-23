# QA Checklist — Arumpuspa (`TS-01`–`TS-12`)

> Acuan: `docs/06-spec.md` §13 & `tasks/plan.md` (`Owner: Ridho / D4`).
> Tandai `[x]` hanya setelah bukti uji (log test / screenshot / URL) tercatat di `tests/qa/results.md`.

| ID | Skenario | Area | Status | Bukti / Catatan |
| --- | --- | --- | --- | --- |
| **TS-01** | 1-Click Demo Login, Register Store B + auto-seed, cross-tenant `404`, Reset Demo aman | Auth & Multi-Store (`FR-01`) | `[ ]` | Menunggu `server/routes/auth.ts` (Oscar) |
| **TS-02** | Stok desimal `3.5 lembar` persisten + quick opname memicu badge `LOW_STOCK` | Inventory (`FR-02`) | `[ ]` | UI Hana siap (mock); menunggu `materials.ts` (Oscar) |
| **TS-03** | `/order/:storeSlug` valid/404 ramah, masuk `PENDING_APPROVAL` tanpa potong stok | Public Order (`FR-03`) | `[ ]` | UI Hakim siap (mock); menunggu `publicOrders.ts` (Oscar) |
| **TS-04** | Triage menyaring sapaan/FAQ ke `FAQ_CLOSED` tanpa membuat baris `orders` | Agent Stage 1 (`FR-04`, `FR-05`) | `[ ]` | Unit test `triage.test.ts` & `orchestrator.test.ts` |
| **TS-05** | Preset *Custom Budget 80k*: log 3 tahap → `PENDING_APPROVAL`, total `<= 80k`, wrapping `0.5` + buffer 15%, HPP 30% + `Rp2.500` | Agent + Domain (`FR-05`–`FR-08`) | `[ ]` | Unit/stub test `orchestrator.test.ts`; tunggu swap `agentDeps` |
| **TS-06** | Preset *Paket 50k Full Crochet*: warning `#FFF9D6` margin di bawah target + saran kompromi | Business Rule (`FR-06`) | `[ ]` | Unit/stub test `orchestrator.test.ts` |
| **TS-07** | Minimal 2 bunga custom satuan + `1 pack Forget Me Not = 4 stem` | Business Rule (`FR-06`) | `[ ]` | Unit/stub test `orchestrator.test.ts` |
| **TS-08** | Non-Catalog Lock: tombol Approve *disabled* di UI + backend `409 Conflict` bila dipaksa; buka kunci saat harga & `craft_minutes` diisi | HITL Gate (`FR-09`) | `[ ]` | UI Hana siap; tunggu `approvalGuard.ts` (Oscar) & `orders.ts` |
| **TS-09** | Post-Approval atomik, anti double-submit (`200` + `409`), stok/slot/`REVENUE`/`COGS_HPP` sinkron | Atomic Tx (`FR-10`) | `[ ]` | Menunggu `orderCommit.ts` (Oscar) |
| **TS-10** | Nota PDF (ImageKit CDN + fallback stream lokal) & email gagal tetap `CONFIRMED` + `FAILED` + tombol Retry | PDF & Mail (`FR-11`) | `[ ]` | `imagekit.ts` unit OK (CDN `404 ENOENT` perlu cek dashboard); `pdfInvoice.ts` & `mailer.ts` ditunda |
| **TS-11** | Draf Restock proaktif muncul saat stok `<= min_stock`; tidak mengubah stok/ledger sebelum Approve | HITL Gate ke-2 (`FR-12`) | `[ ]` | UI Hana siap; tunggu `restockCommit.ts` & `routes/restock.ts` |
| **TS-12** | Simulasi model utama Groq gagal → auto-fallback + tercatat di log; gagal total → `502` banner `#FFDCDC` + Retry | Resilience (`FR-05`, `NFR-03`) | `[ ]` | Unit test `groqClient.test.ts` & `orchestrator.test.ts` |

## Cek Lintas-Skenario Sebelum Code Freeze (Phase 6)
- [ ] Responsif tanpa overflow di `375px`, `768px`, `1024px`, dan `1440px`
- [ ] Nol rahasia/API key/PII asli di repo, bundle client, maupun log server
- [ ] Seluruh file `< 500` baris
- [ ] `npx tsc --noEmit && npm run build` lulus di URL produksi Vercel
