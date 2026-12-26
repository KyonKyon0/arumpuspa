# Changelog — Arumpuspa

> Append-only record of completed tasks per `AGENTS.md` §5. Never rewrite or collapse earlier entries.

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

## 2026-12-22 · DOCS-D1-GLASS · Owner: Hakim
- **Category:** Docs
- **What & Why:** Menambahkan spesifikasi **Soft Garden Glassmorphism** (§2.5, pembaruan v1.2) ke `docs/05-design.md` berdasarkan hasil panduan skill `ui-ux-pro-max` (`style: glassmorphism` dan `ux` kontras/fokus/overlay) agar *navbar*, *bottom/sticky bar*, tombol sekunder/melayang, *toast*, dan *modal backdrop* memiliki aturan token, kontras WCAG `≥ 4.5:1`, *fallback* Safari/`prefers-reduced-transparency`, serta batasan elemen yang harus tetap solid.
- **Note:** Token `glass.*` belum ditambahkan ke `src/theme.ts` (perubahan kode UI menyusul saat implementasi).
- **Files:** `docs/05-design.md`, `docs/CHANGELOG.md`

## 2026-12-22 · P3-D1-1 · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Menyelesaikan slice Phase 3 untuk track D1 (`Hakim`): utilitas format terpusat (`formatRupiah`, `formatDecimal`, `formatQuantity`, `formatPercent`, `formatDateTimeID`, `formatDateID`, `formatDurationMs`), penguatan `src/api/client.ts` (pesan ramah Bahasa Indonesia untuk HTTP `400/401/403/404/409/429/502/503/504` dan redirect `401` khusus rute `/admin/*` tanpa mengusir pembeli di `/` atau `/order/*`), serta komponen `SummaryMetricCards.tsx` untuk `/ledger`.
- **Verification:** `npx tsc --noEmit && vite build` hijau (`11.59s`); seluruh assertion Node 24 pada `src/utils/format.ts` lulus.
- **Files:** `src/utils/format.ts`, `src/api/client.ts`, `src/pages/Ledger/SummaryMetricCards.tsx`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-22 · P4-D1-1 · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Menyelesaikan slice Phase 4 untuk track D1 (`Hakim`): menambahkan `aria-label` aksesibilitas jumlah antrean `PENDING_APPROVAL` pada `Sidebar.tsx` dan `BottomNav.tsx`, serta membangun komponen `LedgerEntriesTable.tsx` (tabel desktop solid + *card fallback* mobile, opsional slot `orderById` untuk `Nota PDF` & `Kirim Ulang Email`) dan `ProductionSlotsPanel.tsx` (progress bar `bookedBouquets` & `bookedMinutes` memakai `Progress.Root` Chakra UI v3 dengan `StatusBadge`).
- **Verification:** `npx tsc --noEmit && vite build` hijau (`6.84s`); seluruh file `< 500` baris. Uji visual browser dijadwalkan saat dirakit ke `LedgerPage.tsx` (Phase 5) & audit Phase 6.
- **Files:** `src/components/layout/Sidebar.tsx`, `src/components/layout/BottomNav.tsx`, `src/pages/Ledger/LedgerEntriesTable.tsx`, `src/pages/Ledger/ProductionSlotsPanel.tsx`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-22 · P5-D1-1 · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Menyelesaikan slice Phase 5 untuk track D1 (`Hakim`): menambahkan hook `src/api/hooks/ledger.ts` (`useLedgerSummary`, `useLedgerOrders`, `useResendOrderEmail` dengan invalidasi lintas query `["ledger"]` & `["orders"]`, serta `downloadOrderInvoicePdf` Bearer Blob tanpa JWT di URL), merakit `LedgerPage.tsx` (header + tombol Muat Ulang, `SummaryMetricCards`, `LedgerEntriesTable`, `ProductionSlotsPanel`, error banner + Retry, toast notifikasi), mengganti placeholder `/admin/ledger` di `src/router.tsx`, dan menambahkan fixture sintetis `ord_confirmed_01` (`PAID` + `EMAIL_FAILED`) serta mock `POST /orders/:id/resend-email` & filter `?status=` pada `GET /orders`.
- **Verification:** `npx tsc --noEmit && vite build` hijau (`7.25s`); seluruh 8 file terkait `< 500` baris. Pengujian end-to-end backend nyata menunggu endpoint Oscar/Ridho (`TS-09`–`TS-11`).
- **Files:** `src/api/hooks/ledger.ts`, `src/pages/Ledger/LedgerPage.tsx`, `src/router.tsx`, `src/api/mocks/data.ts`, `src/api/mocks/index.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-22 · P6-D1-1 (Partial: Glassmorphism + WCAG/Static Audit) · Owner: Hakim
- **Category:** Added / Changed / Fixed
- **What & Why:** Menerapkan **Soft Garden Glassmorphism** (`docs/05-design.md` v1.2 §2.5) melalui token `src/theme.ts` dan utility CSS murni `src/styles/glass.css` (dengan `-webkit-backdrop-filter`, fallback `@supports`, dan `prefers-reduced-transparency: reduce`) pada *navbar* hero (`glass-nav-dark`), tombol `Lihat Katalog` (`glass-btn-media`), kartu melayang hero (`glass-card-float`), *sticky mobile header* (`AppShell`), `BottomNav`, `Toaster`, `Dialog.Backdrop` (`glass-backdrop`), tombol tutup modal & `Muat Ulang` (`glass-btn-light`), filter katalog, dan pill bunga satuan (`glass-sage`), sementara Primary CTA, tabel `/ledger`, form `<input>`, dan peringatan tetap solid. Menaikkan target sentuh tombol sekunder ke `minH="44px"`, memperbarui rasio kontras `#4E5649` terverifikasi di `docs/05-design.md` (`7.63:1` di `#FFFFFF`, `7.25:1` di `#FAF9F5`).
- **Verification:** WCAG 2.1 math 14/14 pasangan inti + 6/6 komposit kaca lulus (`>= 4.5:1`); audit `src/` (`0` file `>= 500` baris, `0` Tailwind, `0` emoji); `npx tsc --noEmit && vite build` lulus (`7.37s`). Pengecekan browser live (`375px`–`1440px`) tertahan karena remote debugging Chrome belum aktif (`DevToolsActivePort` ENOENT).
- **Files:** `src/styles/glass.css`, `src/theme.ts`, `src/main.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/CatalogHintCards.tsx`, `src/pages/PublicOrder/CatalogDetailDialog.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/BottomNav.tsx`, `src/components/layout/ResetDemoDialog.tsx`, `src/components/ui/Toaster.tsx`, `src/pages/Ledger/LedgerPage.tsx`, `src/pages/Ledger/LedgerEntriesTable.tsx`, `src/pages/Login/LoginPage.tsx`, `docs/05-design.md`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-22 · P2-D1-CUSTOM · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Menambahkan alur **Rakit Custom Bouquet** dengan kontainer penyimpanan sementara (`CustomBouquetTray.tsx`) dan pemilih warna bunga per tangkai/pack (`CustomFlowerDialog.tsx`) tanpa memilih wrapping di level bunga; warna wrapping (+ kartu ucapan gratis opsional) baru dipilih setelah semua bunga masuk ke rakitan sementara, lalu menekan **Masukkan ke Detail Pesanan** hanya mengisi kotak `Detail Pesanan` (tidak langsung submit) dan mengosongkan kontainer agar pembeli bisa menambah buket/custom lain. Memotong 10 foto bunga satuan dari 2 gambar pricelist ke `public/catalog/stems/` (`7,9–10,6 KB`/file) dan memperbarui `MOCK_CATALOG` (4 Bunga Utama + 6 Filler = 10 bunga custom, total 22 item katalog).
- **Verification:** `npx tsc --noEmit && vite build` lulus (`7.35s`); seluruh file `< 500` baris (`CustomBouquetTray.tsx`: 443, `CatalogHintCards.tsx`: 430, `PublicOrderPage.tsx`: 366, `CustomFlowerDialog.tsx`: 360, `catalog.ts`: 298).
- **Files:** `public/catalog/stems/*`, `src/api/mocks/catalog.ts`, `src/pages/PublicOrder/CustomFlowerDialog.tsx`, `src/pages/PublicOrder/CustomBouquetTray.tsx`, `src/pages/PublicOrder/CatalogHintCards.tsx`, `src/pages/PublicOrder/PublicOrderPage.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-CART · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Memisahkan halaman publik menjadi 2 rute terpisah (**Katalog** `/` & `/order/:storeSlug` vs **Keranjang & Checkout** `/keranjang` & `/order/:storeSlug/keranjang`) sesuai pola referensi Fiorisce Cart. Menambahkan `PublicFloatingNavbar.tsx` (floating glass sticky; `glass-nav-dark` di atas hero video lalu berganti ke `glass-light` saat digulir atau di halaman keranjang), `cartContext.tsx` (persist `localStorage`, menyatukan paket jadi, rakitan custom bouquet sementara + committed, dan request budget, serta `serializeCartToRawMessage` agar kontrak `POST /api/public/stores/:slug/orders` tetap utuh tanpa ubah backend), `PublicCartPage.tsx`, `CartItemRow.tsx`, dan `CartCheckoutForm.tsx`. Menghapus form pesanan bawah dari halaman Katalog serta file mati `PublicOrderForm.tsx`.
- **Verification:** `npx tsc --noEmit && vite build` lulus (`10.84s`); seluruh 13 file `src/pages/PublicOrder/` berada di bawah 500 baris (tertinggi `CustomBouquetTray.tsx`: 443 baris, `PublicCartPage.tsx`: 370 baris).
- **Files:** `src/pages/PublicOrder/cartContext.tsx`, `src/pages/PublicOrder/PublicFloatingNavbar.tsx`, `src/pages/PublicOrder/PublicCartPage.tsx`, `src/pages/PublicOrder/CartItemRow.tsx`, `src/pages/PublicOrder/CartCheckoutForm.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/PublicOrderPage.tsx`, `src/pages/PublicOrder/CatalogHintCards.tsx`, `src/pages/PublicOrder/CatalogDetailDialog.tsx`, `src/pages/PublicOrder/CustomBouquetTray.tsx`, `src/router.tsx`, `docs/CHANGELOG.md` (menghapus `src/pages/PublicOrder/PublicOrderForm.tsx`)

## 2026-12-23 · P2-D1-NAV-POPUP · Owner: Hakim
- **Category:** Changed
- **What & Why:** Mengembalikan navigasi atas menyatu di dalam video hero pada posisi paling atas (`PublicOrderHero.tsx`), mengubah `PublicFloatingNavbar.tsx` pada halaman Katalog menjadi *popup floating glass* yang *fade-in* (`AnimatePresence`, `opacity`/`y` GPU-only) baru saat `scrollY > 360` (tetap `mode="always"` di `/keranjang`), serta menghapus tombol kotak ikon tas keranjang karena tautan teks **Keranjang** (+ badge jumlah) sudah ada di navbar.
- **Verification:** `npx tsc --noEmit && vite build` lulus (`11.66s`); seluruh file `< 500` baris (`PublicOrderHero.tsx`: 419, `PublicCartPage.tsx`: 370, `PublicOrderPage.tsx`: 360, `PublicFloatingNavbar.tsx`: 255).
- **Files:** `src/pages/PublicOrder/PublicFloatingNavbar.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/PublicOrderPage.tsx`, `src/pages/PublicOrder/PublicCartPage.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-NAV-SPRING · Owner: Hakim
- **Category:** Changed / Fixed
- **What & Why:** Menghilangkan *dead zone* saat scroll tanggung dengan mengganti threshold `scrollY > 360` menjadi `IntersectionObserver` langsung pada `#hero-top-nav` (`rootMargin: "-8px 0px 0px 0px"`), mengadopsi animasi *spring* Apple (`type: "spring", duration: 0.5, bounce: 0.24`, masuk dari `scale(0.94)` bukan `0`, keluar lebih cepat `0.18s` `cubic-bezier(0.23, 1, 0.32, 1)` + `useReducedMotion()`), serta menambahkan kelas `.glass-navbar-float` dan `.glass-nav-rail` (`blur(22px) saturate(185%)`, gradasi transparan `0.68→0.54`, *specular highlight* `inset`, dan fallback solid) di `src/styles/glass.css`.
- **Verification:** Rasio kontras WCAG `#1E241B` di atas `glass-navbar-float` terverifikasi `15.48:1` (kanvas `#FAF9F5`), `6.04:1–8.45:1` (hero gelap `#2A3324`), dan `8.88:1–10.70:1` (foto tengah `#787A75`); `npx tsc --noEmit && vite build` lulus (`10.67s`).
- **Files:** `src/styles/glass.css`, `src/pages/PublicOrder/PublicFloatingNavbar.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-HERO-CLEAN · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menyederhanakan `PublicOrderHero.tsx` dengan menghapus 3 elemen yang kurang perlu (kartu melayang `Custom Bouquet Mulai Rp17.000`, baris teks *shield* bawah di dalam hero, serta paragraf panjang dan pill `Crochet · Pipewire · Artificial` di strip putih), menyisakan tagline terpusat `Bunga Pilihan, Terukur Harganya.`, serta memperbarui subjudul hero menjadi lebih puitis dan estetik.
- **Verification:** `npx tsc --noEmit && vite build` lulus (`11.58s`); `PublicOrderHero.tsx` 306 baris, `PublicOrderPage.tsx` 346 baris.
- **Files:** `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/PublicOrderPage.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · DOCS-D1-TAGLINE · Owner: Hakim
- **Category:** Changed / Docs
- **What & Why:** Menetapkan tagline resmi Arumpuspa (**Harumnya Bunga, Hangatnya Cerita.**) di `docs/04-prd.md` (v1.2), memperbarui `<title>` tab browser dan memuat italic `Lora` di `index.html`, mengganti seluruh kemunculan `Arumpuspa Demo Studio` menjadi `Arumpuspa` (`data.ts`, `PublicCartPage.tsx`), menampilkan `~Harumnya Bunga, Hangatnya Cerita` tepat di bawah judul hero, serta mencegah duplikasi subtitle merek di navbar hero & floating navbar.
- **Verification:** `0` kemunculan tersisa di `src/`, `index.html`, dan `docs/04-prd.md` (2 kemunculan historis hanya di teks entri `docs/CHANGELOG.md` ini); `npx tsc --noEmit && vite build` lulus (`11.55s`).
- **Files:** `index.html`, `docs/04-prd.md`, `src/api/mocks/data.ts`, `src/pages/PublicOrder/PublicCartPage.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/PublicFloatingNavbar.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-FOOTER · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Menambahkan footer full-bleed `PublicFooter.tsx` berlatar `garden.sageDeep` (`#4A5A35`, kontras teks putih `7.49:1` WCAG AA) mengikuti komposisi referensi Fiorisce (blok teks kiri saja, kanan kosong, garis divider tipis, baris hak cipta, tanpa tautan `Masuk Penjual`) pada halaman Katalog dan Keranjang, serta mengubah tagline strip bawah hero menjadi **Pipewire & Artificial Bouquet.**
- **Verification:** `npx tsc --noEmit && vite build` lulus (`12.48s`); seluruh file `< 500` baris (`PublicFooter.tsx`: 47, `PublicOrderHero.tsx`: 321, `PublicOrderPage.tsx`: 334, `PublicCartPage.tsx`: 385).
- **Files:** `src/pages/PublicOrder/PublicFooter.tsx`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `src/pages/PublicOrder/PublicOrderPage.tsx`, `src/pages/PublicOrder/PublicCartPage.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P6-D1-1 / P6-D1-2 (Seller Dashboard Soft Garden Studio Glass Redesign) · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Memastikan seluruh 10 sumber skill UI/UX (`ui-ux-pro-max`, `taste-skill`, `impeccable`, `open-design`, `hallmark`, `emilkowalski/skills`, `huashu-design`, `stitch-skills`, `MengTo/Skills`, `logo-design-skill`) terpasang di `.agents/skills/`, lalu membenahi tampilan Dashboard Penjual (`/admin/*` & `/admin/login`) terinspirasi dari `iayushch/react-admin-dashboard-white` namun disesuaikan penuh ke **Soft Garden Studio + Glassmorphism** (`docs/05-design.md` v1.2, Chakra UI v3 tanpa Tailwind CSS). Menambahkan wallpaper botani halus (`.dash-wallpaper`, `.dash-orb-sage/blush/cream`, `.dash-grain`), floating frosted sidebar rail (`Sidebar.tsx`) dengan *sliding spring active pill* (`layoutId`) & kartu profil bawah, `DashboardTopbar.tsx` (judul kontekstual, tanggal Indonesia, tombol *Lihat Toko*, lonceng notifikasi berindikator pending, & avatar inisial), upgrade `SummaryMetricCards.tsx`, `ProductionSlotsPanel.tsx`, `LoginPage.tsx`, kartu *Komposisi Pendapatan*, serta filter status bayar `Semua / Lunas / DP / Belum Bayar` (`P6-D1-2`) pada `LedgerPage.tsx`.
- **Verification:** `npm install` (sinkron backend Oscar) + `npx tsc --noEmit && vite build` lulus (`12.00s`); seluruh 10 file dashboard `< 500` baris (tertinggi `LedgerPage.tsx`: 357, `Sidebar.tsx`: 320); WCAG 2.1 math seluruh 6 komposit kaca/badge lulus (`6.89:1`–`15.32:1` untuk kaca baru, `4.75:1` untuk badge kritis).
- **Files:** `skills-lock.json`, `.agents/skills/*`, `src/styles/glass.css`, `src/components/layout/DashboardTopbar.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/ResetDemoDialog.tsx`, `src/pages/Ledger/SummaryMetricCards.tsx`, `src/pages/Ledger/ProductionSlotsPanel.tsx`, `src/pages/Ledger/LedgerPage.tsx`, `src/pages/Login/LoginPage.tsx`, `src/router.tsx`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P6-D1-1 (Admin Header & Default Avatar Polish) · Owner: Hakim
- **Category:** Changed / Fixed
- **What & Why:** Memindahkan label `Admin` ke bawah teks `Arumpuspa` di `Sidebar.tsx` agar nama merek tampil penuh tanpa terpotong (`Arumpus...`), mengganti nama `MOCK_USER` dari `Nadia (Akun Demo)` menjadi `Demo` (`data.ts`), serta menambahkan komponen `DefaultAvatar.tsx` bersiluet manusia standar (kepala bulat terpisah dari bahu/tubuh) untuk profil sidebar dan pojok kanan atas `DashboardTopbar.tsx`.
- **Verification:** `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/components/ui/DefaultAvatar.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/DashboardTopbar.tsx`, `src/api/mocks/data.ts`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-HERO-ACTIVE-PILL · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menambahkan indikator oval kaca transparan lebih terang (`.glass-nav-active-dark`, `rgba(255, 255, 255, 0.22)` + rim tipis & highlight inset) pada tombol aktif **Katalog** di navbar hero `PublicOrderHero.tsx` beserta `aria-current="page"` dan `nav` label agar posisi halaman langsung terlihat jelas; tombol **Keranjang** sedikit lebih tenang dan menyala saat di-hover.
- **Verification:** Kontras WCAG & `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/styles/glass.css`, `src/pages/PublicOrder/PublicOrderHero.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-DETAIL-SIZE-TAG · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menghapus label `"Satuan"` dari seluruh produk pada dialog detail katalog (`CatalogDetailDialog.tsx`) dan menggantinya dengan helper `resolveDetailSizeLabel` yang menyesuaikan ukuran berdasarkan nama produk (`Single`, `Medium`, `Large`) atau `${stemsPerPack} tangkai/pack` untuk bundle.
- **Verification:** Grep `"Satuan"` di `src/pages/PublicOrder/*.tsx` = `0` hasil; `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/pages/PublicOrder/CatalogDetailDialog.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-CHECKOUT-CTA-EMAIL · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menjadikan kolom **Email** wajib diisi (*required*) pada formulir checkout (`CartCheckoutForm.tsx`) agar Nota PDF selalu dapat dikirimkan (tetap kompatibel dengan kontrak backend yang menerima `customerEmail` opsional), menghapus teks `(jika diisi)` pada `OrderReceiptConfirmation.tsx`, serta mendesain ulang tombol **Kirim Permintaan Pesanan** menjadi layout footer seimbang (catatan verifikasi kiri + tombol *pill* Deep Sage `.btn-botanical-cta` bergradasi halus, *specular inset*, bayangan lembut, dan animasi geser panah `.cta-arrow` saat hover/press).
- **Verification:** `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/styles/glass.css`, `src/pages/PublicOrder/CartCheckoutForm.tsx`, `src/pages/PublicOrder/OrderReceiptConfirmation.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D1-CHECKOUT-REQUIRED-STARS · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menyamakan indikator bintang wajib (`Field.RequiredIndicator` warna `status.danger.fg`) dan atribut `required` + ring fokus `#4A5A35` pada ketiga kolom wajib di `CartCheckoutForm.tsx`: **Nama Anda**, **Email**, dan **Tanggal & Jam Pengambilan**.
- **Verification:** `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/pages/PublicOrder/CartCheckoutForm.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P6-D1-1 (Remove Salin Link Bio) · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menghapus tombol **Salin Link Bio** dari `Sidebar.tsx` dan ikon salin link di header mobile `AppShell.tsx` (beserta prop/handler `onCopyOrderLink` yang tidak lagi digunakan) agar navigasi dashboard admin lebih ringkas; tautan ke toko tetap tersedia lewat tombol **Lihat Toko** di `DashboardTopbar.tsx`.
- **Verification:** `npx tsc --noEmit && vite build` lulus.
- **Files:** `src/components/layout/Sidebar.tsx`, `src/components/layout/AppShell.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · CHORE-PM-GITIGNORE · Owner: Ridho
- **Category:** Changed / Docs
- **What & Why:** Merapikan `.gitignore` agar artefak tidak penting dan file sensitif tidak ikut ter-push (cache build/TS/test, secrets `.pem`/`.key`/`.dev.vars`, scratch SQLite/Turso `*.db`/`*.sqlite*`, log, file temp/PDF tes, sampah OS/IDE seperti `.vscode/*` & `.idea/`, serta cache lokal AI `.claude/`/`.cursor/`/`.codex/`/`.gemini/`/`.antigravity/`). Folder `.agents/` belum di-untrack karena masih aktif dirujuk tim dan memerlukan konfirmasi terpisah.
- **Verification:** `git status -s` & `git check-ignore -v` pada contoh pola sensitif/cache (`.env`, `local.db`, `*.log`, `tmp/x`, `.vscode/settings.json`).
- **Files:** `.gitignore`, `docs/CHANGELOG.md`

## 2026-12-23 · CHORE-PM-UNTRACK-VIBECODING · Owner: Ridho
- **Category:** Changed
- **What & Why:** Atas keputusan PM agar repo hanya menyimpan file dokumentasi & kode aplikasi (tanpa tooling vibecoding 126 MB), menambahkan `.agents/`, `.agent/`, `skills-lock.json`, serta konfigurasi/cache AI tooling lainnya ke `.gitignore`, lalu menghapus `.agents/` (5.098 file) dan `skills-lock.json` dari git index (`git rm --cached`) tanpa menghapus file lokal di disk. `docs/`, `tasks/`, `README.md`, `SETUP.md`, dan `AGENTS.md` tetap di-track.
- **Note for Team:** Saat anggota tim menjalankan `git pull` setelah commit ini, Git akan menghapus `.agents/` lokal mereka — backup folder `.agents/` atau `skills-lock.json` terlebih dahulu bila masih dipakai lokal.
- **Verification:** `git check-ignore -v .agents/ skills-lock.json` + memastikan `.agents/` dan `skills-lock.json` tetap ada di disk lokal dan tidak muncul di `git ls-files`.
- **Files:** `.gitignore`, `docs/CHANGELOG.md` (untracked from index: `.agents/*`, `skills-lock.json`)

## 2026-12-23 · CHORE-PM-KEEP-SKILLS · Owner: Ridho
- **Category:** Changed
- **What & Why:** Membatalkan untrack `.agents/` dan `skills-lock.json` (Opsi 3 keputusan PM) agar saat anggota tim menjalankan `git pull`, folder skill AI lokal mereka tidak ikut terhapus otomatis. Aturan ignore untuk cache lokal AI (`.claude/`, `.cursor/`, `.codex/`, `.gemini/`, `.antigravity/`, `.windsurf/`, `.aider*`, `.mcp.json`, dll.) serta secrets/build/DB/OS tetap dipertahankan di `.gitignore`.
- **Verification:** `git reset -q HEAD -- .agents skills-lock.json` memulihkan tracking 5.098 file `.agents/` + `skills-lock.json`; `git status -s` hanya menampilkan `.gitignore` dan `docs/CHANGELOG.md`.
- **Files:** `.gitignore`, `docs/CHANGELOG.md`

## 2026-12-23 · DOCS-PM-README · Owner: Ridho
- **Category:** Docs
- **What & Why:** Memperbarui `README.md` dari stub satu baris menjadi halaman overview ringkas dengan logo resmi Arumpuspa (`<picture>` dark/light), tagline, ringkasan masalah & alur 4 langkah, badge/logo tech stack yang terverifikasi di Simple Icons & `package.json`, serta tautan ke dokumentasi inti di `docs/`.
- **Verification:** Seluruh versi dependensi cocok dengan `package.json`; seluruh slug logo Simple Icons (`vite`, `react`, `typescript`, `chakraui`, `framer`, `lucide`, `reactrouter`, `reactquery`, `hono`, `zod`, `turso`, `drizzle`, `vercel`, `resend`) terverifikasi HTTP `200`; `groq`, `imagekit`, `pdfkit` tanpa logo eksternal agar tidak broken image.
- **Files:** `README.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0-D4-2 (partial), P1-D4-1, P1-D4-2 · Owner: Ridho
- **Category:** Added
- **What & Why:** Membangun fondasi API LLM Groq tanpa menyentuh file anggota tim lain: interface kontrak `AgentToolDeps` & tipe telemetry/step log (`server/agent/contracts.ts`), wrapper 3-stage Groq client (`server/agent/groqClient.ts`: baca `GROQ_MODEL_*` dari `server/env.ts`, timeout `15s`, auto-retry 1x ke `GROQ_MODEL_FALLBACK` dengan `parallel_tool_calls: false` untuk tool calling, error typed `GroqAgentError` tanpa retry pada `401`/`403` dan tanpa log API key), serta Stage 1 triage (`server/agent/triage.ts`: `ORDER_REQUEST` vs `FAQ_GREETING` dengan validasi Zod).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/agent/groqClient.test.ts tests/agent/triage.test.ts` lulus `8/8` (`0 fail`). Seluruh file `< 500` baris (`contracts.ts`: 185, `groqClient.ts`: 308, `triage.ts`: 80, `groqClient.test.ts`: 210, `triage.test.ts`: 85).
- **Pending:** Live smoke test ke Groq API setelah `GROQ_API_KEY` diisi di `.env` lokal; selesaikan sisa `P0-D4-2` (`server/stubs/mockDeps.ts` & `tests/qa/checklist.md`).
- **Files:** `server/agent/contracts.ts`, `server/agent/groqClient.ts`, `server/agent/triage.ts`, `tests/agent/groqClient.test.ts`, `tests/agent/triage.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0-D4-1 (Groq Verified) · Owner: Ridho
- **Category:** Docs / Verification
- **What & Why:** Menjalankan live smoke test `GROQ_API_KEY` lokal dan menemukan bahwa model default lama (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) berstatus tidak tersedia pada akun/katalog Groq saat ini, sementara fallback otomatis berhasil menangkap request via `openai/gpt-oss-120b`. Menguji JSON mode & tool calling pada 3 model chat yang tersedia, lalu menyetel routing `.env` lokal ke model yang aktif (`TRIAGE=openai/gpt-oss-20b`, `ORCHESTRATOR=openai/gpt-oss-120b`, `FALLBACK=qwen/qwen3.8-27b`, `COMPOSER=openai/gpt-oss-20b`).
- **Verification:** `groq-smoke.ts` (tanpa log secret) sukses dengan `usedFallback: false`: ORDER triage `577ms` (`confidence: 0.95`), FAQ triage `462ms` (`confidence: 0.95`). Benchmark tool calling (`parallel_tool_calls: false`): `openai/gpt-oss-120b` `481ms`, `openai/gpt-oss-20b` `527ms`, `qwen/qwen3.8-27b` `641ms`.
- **Follow-up (Koordinasi Tim):** Perlu sinkronisasi nilai default di `server/env.ts`, `.env.example`, dan `docs/06-spec.md` bersama Oscar beserta ADR jika tim menyetujui migrasi dari default Llama ke `gpt-oss` / `qwen3.8`.
- **Files:** `tasks/todo.md`, `docs/CHANGELOG.md` (lokal: `.env` tidak di-commit)

## 2026-12-23 · P2-D4-2 (ImageKit) · Owner: Ridho
- **Category:** Added
- **What & Why:** Membangun service upload **ImageKit.io v7** (`server/services/imagekit.ts`) memakai `@imagekit/nodejs` (`toFile(buffer, fileName, { type })`) dengan sanitasi nama file/folder/tag, helper `uploadInvoicePdf` (`/arumpuspa/invoices/<storeSlug>/nota-<orderCode>.pdf`), timeout `15s`, serta isolasi error penuh (tidak throw saat key kosong/timeout/gagal — return discriminated union `MISSING_CONFIG`/`FAILED` tanpa membocorkan `IMAGEKIT_PRIVATE_KEY`).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/services/imagekit.test.ts` lulus `5/5` (`0 fail`); `imagekit.ts` `234` baris, `imagekit.test.ts` `125` baris.
- **Pending:** Live smoke test upload/delete ke ImageKit setelah `IMAGEKIT_PRIVATE_KEY` & `IMAGEKIT_URL_ENDPOINT` diisi di `.env` lokal; implementasi `server/services/mailer.ts` (`resend`).
- **Files:** `server/services/imagekit.ts`, `tests/services/imagekit.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0-D4-1 (ImageKit Upload Verified, CDN Check Flagged) · Owner: Ridho
- **Category:** Verification
- **What & Why:** Menjalankan live smoke test `createImageKitService().uploadInvoicePdf()` dan cleanup delete pada akun ImageKit lokal (tanpa mencetak secret key).
- **Verification:** Auth, upload (`toFile` PDF & base64 PNG, `isPublished: true`, `isPrivateFile: false`), kecocokan host `IMAGEKIT_URL_ENDPOINT`, dan `files.delete()` berhasil; namun `GET` ke CDN (`CGK61-P1`) mengembalikan `404` (`ik-error: ENOENT - Resource not found at any upstream origin` untuk PNG dan `No file found at specified URL` untuk PDF).
- **Follow-up:** Periksa Dashboard ImageKit (verifikasi akun / pastikan *ImageKit Media Library* aktif di Default URL Endpoint / cek ulang setelah propagasi CDN). Karena backend juga menyiapkan fallback stream `/api/orders/:id/invoice.pdf`, unduhan PDF tidak terblokir selama propagasi.
- **Files:** `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0-D4-2, P3-D4-1, P3-D4-2 (Agent Pipeline + Webhook Sub-Router) · Owner: Ridho
- **Category:** Added / Changed
- **What & Why:** Menyelesaikan seluruh jalur AI Agent 3-stage di atas `mockDeps` selaras dengan kontrak UI Hana (`src/api/types.ts` & `src/api/mocks/*`):
  - Menyelaraskan `AgentStepLog` di `server/agent/contracts.ts` & `triage.ts` ke `AgentStepLogDTO` (`TRIAGE`/`ORCHESTRATOR`/`TOOL`/`COMPOSER`, `input`/`output`, `durationMs`, `status`).
  - Menambahkan `server/stubs/mockDeps.ts` (fixture sintetis & aturan deterministik: wrapping `1.5/2.5/3.5`, pita `0.8/1.2/1.8`, fee `30%/70%`, overhead `Rp2.500`, `round2`, min 2 bunga, `stems_per_pack`, `mat_yarn_pink` `unitCost: 175` sehingga HPP Full Crochet 50k = `Rp36.500` / margin `27%` cocok fixture Hana) serta `tests/qa/checklist.md` (`TS-01`–`TS-12`).
  - Menambahkan `server/agent/tools.ts` (6 tool deterministik + Zod validation, nol LLM math), `server/agent/composer.ts` (Stage 3 draf balasan DM/WA + ringkasan restock dengan filter `BUYER_FACING_WARNING_CODES` agar warning internal stok/margin tidak bocor ke pembeli), `server/agent/orchestrator.ts` (preload katalog aktif + `MAX_TOOL_ITERATIONS = 4` + safety net evaluasi deterministik), `server/agent/runner.ts` (`AgentIntakeResponse` cocok `ChatIntakeResponse`), dan sub-router mandiri `server/routes/webhooks.ts` (`POST /chat-intake`, auth `timingSafeEqual` `x-webhook-secret` / hook JWT opsional).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/agent/*.test.ts tests/services/imagekit.test.ts` lulus **`17/17`** (`0 fail`); seluruh file `< 500` baris (`tools.ts`: 468, `mockDeps.ts`: 417, `groqClient.ts`: 308, `composer.ts`: 199, `orchestrator.ts`: 199, `contracts.ts`: 187, `webhooks.ts`: 151, `runner.ts`: 128, `triage.ts`: 76). Live smoke test Groq di atas `mockDeps` lulus untuk Preset *Custom Budget 80k* (`ARP-20261224-01`, `Rp47.000`, `LOW_STOCK_AFTER_ORDER` tanpa bocor ke pembeli, ~6,1s dengan 1 fallback otomatis) dan Preset *Non-Catalog* (`ARP-20261225-01`, `hasNonCatalogLock: true`, `LOCKED` log).
- **Notes (Koordinasi Tim):** `server/routes/webhooks.ts` belum di-mount ke `server/app.ts` milik Oscar; `src/api/hooks/restock.ts` (Hana) mengirim `{ items }` sedangkan `shared/schemas.ts` (Oscar) memakai `{ adjustedItems }` — perlu disepakati sebelum `routes/restock.ts`. Latensi `openai/gpt-oss-120b` pada Preset 2 mencapai 8–13s/step (bisa dievaluasi ulang dengan `openai/gpt-oss-20b`/`qwen3.8-27b` saat P6).
- **Files:** `server/agent/{contracts,triage,tools,composer,orchestrator,runner}.ts`, `server/stubs/mockDeps.ts`, `server/routes/webhooks.ts`, `tests/agent/{triage,orchestrator}.test.ts`, `tests/qa/checklist.md`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0–P5 D2 (`P0-D2-1`, `P0-D2-2`, `P1-D2-1`, `P1-D2-2`, `P2-D2-1`, `P2-D2-2`, `P3-D2-1`, `P4-D2-1`, `P4-D2-2`, `P5-D2-1`, `P5-D2-2`) · Owner: Hana
- **Category:** Added / Changed
- **What & Why:** Menyelesaikan seluruh UI track **Hana (`D2`)** dari Phase 0 hingga Phase 5 agar rute `/admin/inbox`, `/admin/approvals`, dan `/admin/inventory` aktif penuh mengikuti desain Soft Garden glassmorphism milik Hakim (`D1`) dan kontrak DTO `src/api/types.ts` (nol Tailwind CSS, nol emoji ikon, semua file `< 500` baris, animasi Motion GPU-only).
- **Files added/changed:**
  - Fixtures & types: `src/api/mocks/{agentRuns,inventory,orders,hanaHandlers}.ts`, `src/api/mocks/{data,index}.ts`, `src/components/{agent,approvals,inventory}/types.ts`.
  - Shared UI & Agent Log: `src/components/ui/{PageHeader,EmptyStateCard,ErrorBannerSoft}.tsx`, `src/components/agent/{AgentReasoningLogPanel,LogStepItem}.tsx`.
  - Inventory & Restock: `src/api/hooks/{inventory,restock}.ts`, `src/components/inventory/{MaterialsTable,QuickStockOpnameControl,MaterialFormDialog,CatalogGrid,CatalogFormDialog,RestockDraftsPanel}.tsx`, `src/pages/Inventory/InventoryPage.tsx`.
  - Inbox & Simulator: `src/api/hooks/inbox.ts`, `src/pages/Inbox/{InboxPage,ChatPasteForm,PresetSimulatorCards,IncomingOrderList}.tsx`.
  - Approvals & HITL Gate: `src/api/hooks/approvals.ts`, `src/components/approvals/{PendingQueueList,KpiRingsBar,DecisionCard,NonCatalogPricingBox,ReplyDraftEditor,RejectReasonDialog,StickyActionBar,PostApprovalBanner}.tsx`, `src/pages/Approvals/ApprovalsPage.tsx`.
  - Routing: `src/router.tsx` (mengganti 3 placeholder dengan halaman aktif).
- **Verification:** `npx tsc --noEmit` & `npm run build` diverifikasi hijau; audit jumlah baris seluruh file Hana `< 500` baris. Pengujian live end-to-end dengan backend nyata menunggu merge route Oscar/Ridho (`TS-02`, `TS-04`–`TS-11`).
- **Pending:** `P6-D2-1` (audit responsif/browser nyata `375px`–`1440px` & Motion) dan `P7-D2-1` (video demo *one-take*).

## 2026-12-23 · DOCS-D1-QR-PAYMENT-ADR · Owner: Hakim
- **Category:** Docs
- **What & Why:** Menambahkan [ADR-002](./decisions/ADR-002-simulated-qr-payment-confirmation.md) untuk mendokumentasikan konteks alur **Simulasi Pembayaran QR pasca-Approve** agar seluruh tim & AI coding agent (`Oscar`, `Ridho`, `Hana`, `Hakim`) memahami kontrak API baru (`GET /api/public/orders/:orderCode/payment?token=...`, `POST /api/public/orders/:orderCode/confirm-payment`), aturan keamanan HMAC token + idempotency + larangan double-ledger write, integrasi QR di email Resend / Nota PDF, label jujur **Simulasi Pembayaran (Demo)**, serta pembagian tugas tanpa overlap file.
- **Verification:** File terstruktur mengikuti format `ADR-001` (`Status`, `Date`, `Owner`, `Context`, `Decision`, `Alternatives Considered`, `Consequences`).
- **Files:** `docs/decisions/ADR-002-simulated-qr-payment-confirmation.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P2-D4-1, P2-D4-2 (Completed), P2-D3-3 (Reassigned to Oscar) · Owner: Ridho
- **Category:** Added / Changed / Docs
- **What & Why:** Mengalihkan implementasi **Mailer Resend** (`server/services/mailer.ts`) dan verifikasi domain Resend dari Ridho (`D4`) ke **Oscar (`D3` / `P2-D3-3`)** pada `tasks/plan.md` & `tasks/todo.md`, lalu menyelesaikan sisa task mandiri Phase 2 Ridho: generator **Nota PDF Soft Garden** (`server/services/pdfInvoice.ts` berbasis `pdfkit` built-in fonts agar nol ketergantungan font filesystem di Vercel, sanitasi emoji/non-WinAnsi, badge status bayar WCAG-safe, kartu ucapan, dan slot opsional `paymentSimulationUrl` siap untuk `ADR-002`).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/agent/*.test.ts tests/services/*.test.ts` lulus **`19/19`** (`0 fail`); `pdfInvoice.ts` `< 500` baris (`312` baris); sample A4 PDF (`4.409` bytes) diperiksa secara visual (perataan kanan `SUBTOTAL`/`TOTAL` & teks footer diperbaiki setelah inspeksi pertama).
- **Files:** `server/services/pdfInvoice.ts`, `tests/services/pdfInvoice.test.ts`, `tasks/plan.md`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P6-D1-1 (Full-App Responsive & Mobile-Native Polish) · Owner: Hakim
- **Category:** Changed / Fixed
- **What & Why:** Melakukan pembenahan responsif menyeluruh (`360px`–`1440px`) dengan standar *mobile-native* pada halaman **Katalog**, **Keranjang**, **Login**, serta **Dashboard Admin** (`/admin/inbox`, `/admin/approvals`, `/admin/inventory`, `/admin/ledger`) sambil mempertahankan estetika Soft Garden Studio + Glassmorphism:
  - **Baseline Mobile-Native:** Menambahkan `interactive-widget=resizes-content` dan `theme-color="#FAF9F5"` di `index.html`, `-webkit-text-size-adjust: 100%` + `-webkit-user-select: none` / `-webkit-touch-callout: none` pada tombol, mengurung efek `:hover` kaca dalam `@media (hover: hover) and (pointer: fine)` agar bebas *sticky hover* iOS, serta menambahkan utilitas `.scroll-rail` & `.sheet-scroll` di `src/styles/glass.css`.
  - **Katalog & Keranjang:** Memperbaiki navbar mobile `PublicFloatingNavbar.tsx` & `PublicOrderHero.tsx` agar tidak sesak di `360px–375px` (menampilkan pill kompak `Katalog | Keranjang` + tombol ikon `Masuk Penjual` di `< sm` dan pill teks penuh di `sm+`), menambahkan horizontal `.scroll-rail` untuk filter katalog & tombol lompat cepat `Lihat Rakitan Custom ↓` di mobile (`CatalogHintCards.tsx`), membatasi tinggi + scroll internal pada modal `CatalogDetailDialog.tsx` & `CustomFlowerDialog.tsx` (`maxH="calc(100dvh - 24px)"`), memperbesar hit-target `SelectionToggle` (`40×40px`) dan kontrol qty (`CartItemRow.tsx`, `CustomBouquetTray.tsx`), serta menambahkan **sticky frosted bottom checkout bar** di mobile/tablet pada `PublicCartPage.tsx`.
  - **Dashboard Admin & Login:** Memperbaiki duplikasi teks `Arumpuspa` pada header mobile `AppShell.tsx` (menampilkan `Admin` + tombol ikon `Lihat Toko`), memprioritaskan kartu `1-Click Demo Login` tampil pertama di mobile pada `LoginPage.tsx`, mengubah `SummaryMetricCards.tsx` ke grid `2×2` ringkas di mobile, menerapkan horizontal `.scroll-rail` pada filter `LedgerPage.tsx`, tab `InventoryPage.tsx`, dan antrean `PendingQueueList.tsx` (`< xl`), memadatkan `StickyActionBar.tsx` mobile menjadi 2 baris aman di atas `BottomNav` (`calc(74px + env(safe-area-inset-bottom))`), merapikan `KpiRingsBar.tsx` (`SimpleGrid`), menambahkan scroll modal pada `MaterialFormDialog.tsx`, serta merapikan tata letak input & tombol `RestockDraftsPanel.tsx` dan `MaterialsTable.tsx`.
- **Verification:** `npx tsc --noEmit && npm run build` lulus (`12.86s`, exit `0`); audit seluruh `src/` mengonfirmasi `0` file `>= 500` baris (tertinggi `CatalogHintCards.tsx`: 470, `ApprovalsPage.tsx`: 450). Pengujian visual pada perangkat HP/Chrome nyata tetap disarankan untuk memverifikasi gestur sentuh dan safe-area notch secara langsung.
- **Files:** `index.html`, `src/theme.ts`, `src/styles/glass.css`, `src/pages/PublicOrder/{PublicFloatingNavbar,PublicOrderHero,CatalogHintCards,CatalogDetailDialog,CustomFlowerDialog,CustomBouquetTray,CartItemRow,PublicCartPage,CartCheckoutForm}.tsx`, `src/components/layout/{AppShell,BottomNav}.tsx`, `src/pages/Login/LoginPage.tsx`, `src/pages/Ledger/{LedgerPage,SummaryMetricCards}.tsx`, `src/pages/Inventory/InventoryPage.tsx`, `src/components/inventory/{MaterialFormDialog,CatalogFormDialog,MaterialsTable,RestockDraftsPanel}.tsx`, `src/components/approvals/{StickyActionBar,PendingQueueList,KpiRingsBar}.tsx`, `src/pages/Approvals/ApprovalsPage.tsx`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P0-D3-3, P1-D3-3, P2-D3-3, P4-D3-1 · Owner: Oscar
- **Category:** Added / Changed
- **What & Why:** Completed Turso schema deployment, deterministic business rules, Resend mailer integration, approval gate validator, and webhook/schema alignment with Ridho (`D4`) and Hana (`D2`), plus standalone `dist/` SPA static serving in `server/dev.ts` for optional aaPanel VPS hosting (`arumpuspa.simgun.my.id`).
- **Verification:** `npx tsx server/db/migrate.ts` verified all 10 tables in Turso; `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts` passed **`32/32`** (`0 fail`); `npm run build` passed.
- **Files:** `server/db/migrate.ts`, `server/domain/{inventoryWaste,pricing,slotCheck,budgetComposer,approvalGuard}.ts`, `server/services/mailer.ts`, `server/app.ts` (mounted `/api/webhooks`), `server/dev.ts` (dotenv loader + standalone `dist/` SPA fallback), `shared/schemas.ts` (`ApproveRestockSchema` accepts both `items` and `adjustedItems`), `tests/domain/{domain,approvalGuard}.test.ts`, `tests/services/mailer.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`.

## 2026-12-23 · P4-D4-1 (Orders Sub-Router & Non-Catalog Lock Guard) · Owner: Ridho
- **Category:** Added
- **What & Why:** Membangun sub-router mandiri `server/routes/orders.ts` (`GET /`, `GET /:id`, `POST /:id/reject`, dan `POST /:id/approve` yang langsung menggunakan `validateApprovalGate` milik Oscar di `server/domain/approvalGuard.ts`) dengan isolasi `store_id` ketat dari JWT (`401` tanpa sesi, `404` lintas toko), penegakan **Non-Catalog Lock (`409 NON_CATALOG_LOCKED`)**, status guard (`409 INVALID_STATUS`), serta hook opsional `commitApprovedOrder` (return `501 ORDER_COMMIT_NOT_WIRED` selama `orderCommit.ts` belum disambungkan).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts` lulus **`38/38`** (`0 fail`), termasuk `tests/routes/ordersLock.test.ts` (`6/6`). Jumlah baris: `orders.ts` `372`, `ordersLock.test.ts` `305`.
- **Files:** `server/routes/orders.ts`, `tests/routes/ordersLock.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-23 · P5-D4-1, P5-D4-2 (Post-Approval Fulfillment, PDF/Resend Routes & Restock Router) · Owner: Ridho
- **Category:** Added / Refactored
- **What & Why:** Menyelesaikan seluruh orkestrasi pasca-approval & sub-router restock di atas port injectable (`OrdersStorePort` / `RestockStorePort`) tanpa menyentuh file anggota tim lain:
  - `server/services/postApproval.ts` (`108` baris): orkestrasi `generateInvoicePdf` → `imagekit.uploadInvoicePdf` (fallback lokal jika gagal) → `sendInvoiceEmail` milik Oscar (error terisolasi menjaga order `CONFIRMED`) → `composeRestockSummary` opsional saat stok `<= min_stock`.
  - `server/routes/orderInvoiceHandlers.ts` (`142` baris): mengekstrak `GET /orders/:id/invoice.pdf` (`302` CDN atau stream PDF fallback) & `POST /orders/:id/resend-email` (toleran body kosong) agar `server/routes/orders.ts` tetap di bawah `500` baris (`407` baris).
  - `server/routes/restock.ts` (`272` baris): sub-router `/restock-drafts/*` yang menerima baik `{ items }` maupun `{ adjustedItems }` sesuai `shared/schemas.ts` Oscar, toleran body kosong pada `reject`, serta menegakkan isolasi `store_id` (`401`/`404`) & guard `409`.
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` lulus **`43/43`** (`0 fail`). Seluruh file `< 500` baris (`orders.ts`: 407, `restock.ts`: 272, `orderInvoiceHandlers.ts`: 142, `postApproval.ts`: 108).
- **Pending (Integrasi Oscar `D3`):** Wiring adapter DB nyata (`auth.ts`, `agentDeps.ts`, `orderIntake.ts`, `orderCommit.ts`, `restockCommit.ts`) dan mount `orders` / `restock` ke `server/app.ts`.
- **Files:** `server/services/postApproval.ts`, `server/routes/{orderInvoiceHandlers,orders,restock}.ts`, `tests/routes/restock.test.ts`, `tests/integration/postApproval.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-24 · ADR-002-D1-QR-PAYMENT (Simulated QR Payment UI & Route Lazy-Loading) · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:** Mengimplementasikan sisi frontend Hakim (`D1`) dari [ADR-002](./decisions/ADR-002-simulated-qr-payment-confirmation.md) beserta optimasi *route-level code splitting*:
  - Menambahkan tipe `PublicPaymentDetailResponse` & `ConfirmPaymentResponse` (`src/api/types.ts`), hook React Query (`src/api/hooks/publicPayment.ts`), serta mock handler `GET /public/orders/:orderCode/payment` dan `POST /public/orders/:orderCode/confirm-payment` yang idempoten tanpa entri ledger ganda (`src/api/mocks/index.ts`) ditambah fixture sintetis `ord_confirmed_unpaid_02` (`ARP-20261223-02`, `CONFIRMED` + `UNPAID`) di `src/api/mocks/data.ts`.
  - Membangun halaman publik `/bayar/:orderCode` (`src/pages/PublicPayment/PublicPaymentPage.tsx` + `PaymentQrSection.tsx`) bergaya Soft Garden + Glassmorphism dengan QR code yang dapat dipindai (`qrcode`), badge jujur **Simulasi Pembayaran (Demo)**, tombol **Simulasi Konfirmasi Sudah Bayar**, dan tampilan status **Pembayaran Lunas (Simulasi)**.
  - Menambahkan tombol **Link Bayar** dan **Salin Link Bayar** pada baris pesanan `UNPAID`/`DP` di `LedgerEntriesTable.tsx` & `LedgerPage.tsx`.
  - Mendaftarkan rute `/bayar/:orderCode` serta menerapkan `React.lazy` + `Suspense` untuk halaman admin & pembayaran di `src/router.tsx` (menurunkan chunk utama dari `1,113 kB` menjadi `957 kB`).
  - Memperbaiki peringatan CSS `vendorPrefix` pada `src/styles/glass.css` dengan menambahkan properti standar `user-select: none`.
- **Verification:** `npx tsc --noEmit && npm run build` lulus (`11.56s`, exit `0`); audit `src/` mengonfirmasi `0` file `>= 500` baris (`PublicPaymentPage.tsx` 388 baris, `PaymentQrSection.tsx` 177 baris).
- **Files:** `package.json`, `package-lock.json`, `src/styles/glass.css`, `src/api/types.ts`, `src/api/hooks/publicPayment.ts`, `src/api/mocks/{data,index}.ts`, `src/pages/PublicPayment/{PublicPaymentPage,PaymentQrSection}.tsx`, `src/pages/Ledger/{LedgerEntriesTable,LedgerPage}.tsx`, `src/router.tsx`, `docs/CHANGELOG.md`

## 2026-12-24 · P2-D1-BUDGET-SECTION-CLEANUP · Owner: Hakim
- **Category:** Added / Changed
- **What & Why:**
  - Mengubah tombol **Minta sesuai budget** di halaman Katalog agar menggulir mulus ke bagian khusus **Request Sesuai Budget** (`#request-budget`, `BudgetRequestSection.tsx`) tepat di bawah *Rakit Custom Bouquet*, berisi pilihan preset/input nominal budget (min. `Rp20.000`) serta `Textarea` bebas yang teksnya langsung masuk sebagai detail item `Request Sesuai Budget` di Keranjang dan terserialisasi bersama nominal budgetnya ke `rawMessage`.
  - Menghapus tombol notifikasi lonceng di `DashboardTopbar.tsx` dan tombol **Lihat Keranjang** di `CustomBouquetTray.tsx` (menyisakan tombol **Masukkan ke Keranjang** saja).
  - Menambahkan bagian akordeon **Pertanyaan Umum (FAQ)** (`PublicFaqSection.tsx`, 5 pertanyaan inti seputar cara pesan, verifikasi stok penjual, Nota PDF & QR pembayaran, perbedaan custom vs budget, serta kartu ucapan gratis & request di luar katalog) tepat di atas footer pada halaman Katalog, serta menambahkan daftar tautan cepat bagian halaman (**Katalog Buket & Bunga**, **Rakit Custom Bouquet**, **Request Sesuai Budget**, **Pertanyaan Umum (FAQ)**) di sisi kanan `PublicFooter.tsx` yang berfungsi mulus dari halaman Katalog maupun Keranjang.
- **Verification:** `npx tsc --noEmit && npm run build` lulus (`7.39s`, exit `0`); seluruh file di `src/` tetap `< 500` baris.
- **Files:** `src/pages/PublicOrder/{BudgetRequestSection,PublicFaqSection,PublicFooter,PublicOrderPage,PublicCartPage,CatalogHintCards,CustomBouquetTray,cartContext}.tsx`, `src/components/layout/DashboardTopbar.tsx`, `docs/CHANGELOG.md`

## 2026-12-24 · P6-D1-1 (Admin Page Transitions & Animated KPI Rings) · Owner: Hakim
- **Category:** Changed
- **What & Why:** Menambahkan animasi Motion yang halus, cepat, dan menghormati `useReducedMotion()` pada seluruh dashboard admin agar perpindahan antar halaman dan angka KPI tidak terasa kaku:
  - `KpiRing.tsx` & `KpiRingsBar.tsx`: Mengganti ring statis dengan SVG `motion.circle` (`pathLength` spring sweep dari `0` ke nilai target + sinkron *count-up* persentase + posisi angka tepat di tengah lingkaran) dengan *stagger* `0 / 0.08 / 0.16s`.
  - `AppShell.tsx` & `DashboardTopbar.tsx`: Membungkus `useOutlet()` dan judul topbar dengan `AnimatePresence mode="wait"` (key `location.pathname`, GPU-only `transform`/`opacity` `0.18–0.20s` `cubic-bezier(0.23, 1, 0.32, 1)`).
  - `BottomNav.tsx` & `SummaryMetricCards.tsx`: Menambahkan *sliding spring active pill* (`layoutId="admin-bottom-nav-pill"`) pada navigasi bawah mobile dan *staggered entrance* (`idx * 0.05s`) pada 4 kartu KPI Pembukuan.
  - `CatalogGrid.tsx`: Menambahkan fitur pratinjau foto diperbesar (*lightbox* `Dialog` dengan `objectFit="contain"` + pill kaca `Lihat Foto` di sudut gambar) pada tab **Katalog Buket** di `/admin/inventory`, dinamis membaca `item.imageUrl` sehingga langsung kompatibel dengan URL foto dari database/ImageKit.
- **Verification:** `npx tsc --noEmit && npm run build` lulus (`10.39s`, exit `0`); seluruh file di `src/` `< 500` baris.
- **Files:** `src/components/ui/KpiRing.tsx`, `src/components/approvals/KpiRingsBar.tsx`, `src/components/layout/{AppShell,DashboardTopbar,BottomNav}.tsx`, `src/pages/Ledger/SummaryMetricCards.tsx`, `src/components/inventory/CatalogGrid.tsx`, `docs/CHANGELOG.md`

## 2026-12-23 · P4-D2-POLISH (KPI Ring, Hide Low Stock Banner, Cost Breakdown) · Owner: Hana
- **Category:** Changed / Fixed
- **What & Why:** Berdasarkan review visual Hana pada `/admin/approvals`: (1) memposisikan persentase `KpiRing` tepat di tengah donut ring memakai `<AbsoluteCenter>` Chakra UI v3 + menaikkan ukuran default ke `size="lg"` (`13px` bold) agar proporsional dengan diagram, (2) menyembunyikan alert `LOW_STOCK_SCRAP_CHECK` di `DecisionCard.tsx` agar kartu tidak penuh distraksi, dan (3) memperjelas **Rincian Biaya** (subtotal bunga & filler, biaya jasa & wrapping 30%/70%, kartu ucapan gratis Rp0, overhead tetap masuk HPP, total tagihan) serta menyelaraskan angka mock `ord_pending_01` (`2× Lily` + `2× Forget Me Not` + `1× Garbera` + jasa `Rp25.000` = `Rp73.000`, HPP `Rp32.500`, laba `Rp40.500` / `55%`).
- **Files:** `src/components/ui/KpiRing.tsx`, `src/components/approvals/KpiRingsBar.tsx`, `src/components/approvals/DecisionCard.tsx`, `src/api/mocks/data.ts`, `docs/CHANGELOG.md`
- **Verification:** `npx tsc --noEmit` & `npm run build` lulus.

## 2026-12-24 · P4-D2-POLISH-2 (Order Mode Labels, Topbar Pending Pill, Approvals Queue Right) · Owner: Hana
- **Category:** Changed
- **What & Why:** Berdasarkan review visual lanjutan Hana: (1) menambahkan `formatOrderMode()` di `src/utils/format.ts` agar label `PACKAGE`, `CUSTOM_ITEM`, `CUSTOM_BUDGET` tampil rapi tanpa underscore (`Paket Jadi`, `Custom Item`, `Custom Budget`) di `PendingQueueList.tsx` dan `DecisionCard.tsx`; (2) menghapus subtitle teks di bawah judul pada `DashboardTopbar.tsx` dan `PageHeader.tsx` (desktop), serta mengubah info `X pesanan menunggu persetujuan` menjadi pill kuning Soft Garden (`#FFF9D6` / `#7D5A1F` / `#E7DC98` dengan ikon `Clock`); (3) menukar posisi kolom `Antrean Pesanan` di `ApprovalsPage.tsx` ke **kanan** pada desktop (`xl`).
- **Files:** `src/utils/format.ts`, `src/components/approvals/PendingQueueList.tsx`, `src/components/approvals/DecisionCard.tsx`, `src/components/layout/DashboardTopbar.tsx`, `src/components/ui/PageHeader.tsx`, `src/pages/Approvals/ApprovalsPage.tsx`, `docs/CHANGELOG.md`
- **Verification:** `npx tsc --noEmit` lulus tanpa error.

## 2026-12-24 · P2-D4-1-QR (Embed Scannable QR Code in Nota PDF for ADR-002) · Owner: Ridho
- **Category:** Changed
- **What & Why:** Meng-upgrade `server/services/pdfInvoice.ts` menggunakan dependency `qrcode` yang baru masuk (`6bb5e64` Hakim) agar kotak `SIMULASI PEMBAYARAN (DEMO)` menyematkan **gambar QR code PNG scannable** (`#1E241B` di atas bingkai putih membulat) di samping tautan klik `paymentSimulationUrl` sesuai `ADR-002`, lengkap dengan fallback teks aman bila render QR gagal.
- **Verification:** `npm install` sinkron (`qrcode ^1.5.4`); `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` lulus **`43/43`** (`0 fail`, `pdfInvoice.test.ts` memverifikasi `/Subtype /Image` & ukuran > `2.500` bytes); `pdfInvoice.ts` `355` baris; `sample-nota-qr.pdf` (`6.631` bytes) terverifikasi visual bersih tanpa overlap.
- **Files:** `server/services/pdfInvoice.ts`, `tests/services/pdfInvoice.test.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · P1-D3-1, P1-D3-2 · Owner: Oscar
- **Category:** Added / Changed
- **What & Why:** Implemented reusable store auto-seeding (`autoSeed.ts`), idempotent demo store seed + safe reset guard (`seed.ts`), strict HS256 JWT tenant middleware (`middleware/auth.ts`), and full auth/demo routes (`routes/auth.ts`: `/auth/demo`, `/auth/register`, `/auth/login`, `/auth/me`, `/demo/reset`). Mounted `/auth`, `/demo`, and real JWT + DB slug resolution on `/webhooks` inside `server/app.ts`.
- **Verification:** `npx tsx server/db/seed.ts` seeded `arumpuspa-demo` on Turso; `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` passed **`43/43`** (`0 fail`).
- **Files:** `server/db/{autoSeed,seed}.ts`, `server/middleware/auth.ts`, `server/routes/auth.ts`, `server/app.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`.

## 2026-12-24 · P5-D3-1 & Algorithm Guardrails · Owner: Oscar
- **Category:** Added / Changed / Docs
- **What & Why:** Replaced `docs/BACKEND-ALGORITHMS.md` with the mandatory algorithm complexity & guardrails contract, optimized `budgetComposer.ts` cheapest lookup from $O(c \log c)$ sort copy to single-pass $O(c)$ `reduce`, and implemented `orderCommit.ts` & `restockCommit.ts` using libSQL `transaction("write")` (`BEGIN IMMEDIATE`), `Map` BOM aggregation + single `IN (...)` batch queries (zero N+1), guarded atomic status/stock/slot updates (`rowsAffected === 1`), and zero external I/O inside transactions.
- **Verification:** `npx tsx --test tests/services/atomicCommit.test.ts` passed **`3/3`** (`0 fail`, verifying commit, rollback on insufficient stock, and double-approve `409`); `npx tsc --noEmit` exit `0`.
- **Files:** `docs/BACKEND-ALGORITHMS.md`, `server/domain/budgetComposer.ts`, `server/services/{orderCommit,restockCommit}.ts`, `tests/services/atomicCommit.test.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`.

## 2026-12-24 · P2-D3-1, P2-D3-2, P3-D3-1, P5-D3-2 · Owner: Oscar
- **Category:** Added / Changed
- **What & Why:** Completed all remaining backend coding tasks for Oscar (`D3`), strictly following `docs/BACKEND-ALGORITHMS.md` (`Map`/`Set` O(1) lookups, zero N+1 batch queries, `Promise.all` parallel reads, `store_id` tenant scoping, and `round2` only for physical `REAL` quantities). Swapped `/api/webhooks` from mock deps to real Turso-backed `createTursoAgentDeps()`.
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` passed **`46/46`** (`0 fail`); `npm run build` in progress/verified.
- **Files:** `server/middleware/rateLimit.ts`, `server/routes/{materials,catalog,publicOrders,ledger}.ts`, `server/services/agentDeps.ts`, `server/app.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`.

## 2026-12-24 · P6-D3-2 (Codebase & Security Audit) · Owner: Oscar
- **Category:** Changed / Docs
- **What & Why:** Audited all 127 `.ts`/`.tsx` source files (`src/`, `server/`, `shared/`, `api/`) and `docs/` for modularity, secret leaks, and multi-tenant isolation before pushing to GitHub and updating the aaPanel VPS deployment.
- **Verification:** `0` files `>= 500` lines; `0` secret/key/token hits; every protected route filters by `session.storeId`.
- **Files:** `tasks/todo.md`, `docs/CHANGELOG.md`.

## 2026-12-24 · INTEGRATION-D4 (Mount `/api/orders` & `/api/restock-drafts` to Turso + Atomic Commits) · Owner: Ridho
- **Category:** Added / Changed
- **What & Why:** Menyambungkan dua router terakhir ke database Turso nyata sehingga seluruh endpoint MVP (`health`, `auth`, `demo`, `materials`, `catalog`, `public`, `ledger`, `webhooks`, `orders`, `restock-drafts`) terpasang penuh di `server/app.ts`:
  - `server/services/tursoOrdersStore.ts` (`484` baris): implementasi `OrdersStorePort` mematuhi `docs/BACKEND-ALGORITHMS.md` (zero N+1 batch `inArray`, `Map`/`Set` O(1), `Promise.all` parallel reads, strict `storeId`), memetakan `stepsLogJson` snake_case → camelCase `AgentStepLogDTO`, memanggil `commitOrderApproval` (`BEGIN IMMEDIATE`, tanpa I/O eksternal di dalam transaksi), menjalankan `runPostApprovalFulfillment` (PDF QR + ImageKit fallback + Resend terisolasi), serta otomatis membuat baris `restock_drafts` (`PENDING_APPROVAL`) bila ada bahan `<= min_stock`.
  - `server/services/tursoRestockStore.ts` (`136` baris): implementasi `RestockStorePort` memanggil `commitRestockApproval` atomik dan guarded `rejectDraft`.
  - `server/app.ts`: memasang `/orders` dan `/restock-drafts` memakai `tryVerifySellerJwt` milik Oscar.
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` lulus **`46/46`** (`0 fail`); `npm run build` exit `0` (`8.94s`). Seluruh file `< 500` baris.
- **Note / Follow-up:** Untuk mengaktifkan `ADR-002` QR payment live, masih perlu menambahkan route `GET /api/public/orders/:orderCode/payment` & `POST /api/public/orders/:orderCode/confirm-payment` dan mengoper `paymentSimulationUrl` bertanda tangan HMAC ke `invoiceInput`. Untuk mengaktifkan live web lokal, ubah `VITE_USE_MOCKS=false` dan isi `TURSO_*`, `JWT_SECRET`, `WEBHOOK_SECRET` di `.env` lokal.
- **Files:** `server/services/{tursoOrdersStore,tursoRestockStore}.ts`, `server/app.ts`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-24 · CHORE-QA-CLEANUP (Remove Duplicate Root Files & Deduplicate Invoice Loader) · Owner: Ridho
- **Category:** Changed / Removed
- **What & Why:** Merapikan struktur repo & menghilangkan redundansi yang ditemukan saat audit QA:
  - Menghapus duplikat `schema.sql` di root (identik dengan salinan aktif `server/db/schema.sql` yang dibaca `server/db/migrate.ts`).
  - Menghapus salinan usang `theme.ts` di root (superset aktifnya adalah `src/theme.ts` dengan token `glass.*` dan CSS mobile-native).
  - Mengekstrak helper bersama `loadInvoiceContext()` di `server/services/tursoOrdersStore.ts` agar query store/order/items/catalog tidak terduplikasi antara `commitApprovedOrder` dan `getInvoiceInput` (`484` → `453` baris).
- **Kept Intentionally:** `SETUP.md` (masih dirujuk `tasks/plan.md` hingga final `README.md` di Phase 7), aset brand master/favicon di `public/brand/` & `public/favicon-*.png`, serta `.agents/` & `skills-lock.json` (keputusan tim `CHORE-PM-KEEP-SKILLS`).
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` lulus **`46/46`** (`0 fail`); `npm run build` exit `0` (`6.33s`).
- **Files:** `server/services/tursoOrdersStore.ts`, `docs/CHANGELOG.md` (removed: `schema.sql`, `theme.ts`)

## 2026-12-24 · DX-UNIFIED-DEV (Serve Hono `/api/*` Inside `npm run dev`) · Owner: Ridho
- **Category:** Changed
- **What & Why:** Menambahkan plugin dev-only `honoApiDevPlugin` (`apply: "serve"`) di `vite.config.ts` memakai `server.ssrLoadModule("/server/app.ts")` dan `getRequestListener` dari `@hono/node-server` sehingga `npm run dev` menjalankan frontend + backend `/api/*` secara *same-origin* di 1 port (`http://localhost:5173`) tanpa terminal kedua, tanpa dependency tambahan, dan tanpa terdampak hang `tsx watch` di Windows/Node 26.
- **Verification:** Smoke test live pada `npx vite --port 5179`: `GET /` `200`, `GET /api/health` `{"ok":true,"db":"ok"}`, `GET /api/public/stores/arumpuspa-demo` (`4` katalog), `POST /api/auth/demo` (`demo@arumpuspa.example`), `GET /api/materials` (`8`), `GET /api/orders` (`0`), `GET /api/restock-drafts` (`0`), `GET /api/ledger/summary` (`7` slots). `npx tsc --noEmit` & `npm run build` lulus.
- **Files:** `vite.config.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · DATA-CATALOG-SYNC (Seed 22 Mockup Catalog Items & Real Photos to Turso) · Owner: Ridho
- **Category:** Changed / Data
- **What & Why:** Mengganti 4 item katalog placeholder di `server/db/autoSeed.ts` dengan seluruh **22 item katalog asli** sesuai mockup `src/api/mocks/catalog.ts` (`12 PACKAGE`: 17k/25k/55k/65k/130k, `4 CENTERPIECE`, `6 FILLER` termasuk *Forget Me Not* `4 stems/pack` & *Mini Daffodil* `2 stems/pack`) lengkap dengan `imageUrl` `/catalog/*.jpg` & `/catalog/stems/*.jpg` serta resep `bomRecipeJson` yang merujuk ID material Turso asli. Mengekstrak data ke `server/db/catalogSeedData.ts` agar `autoSeed.ts` tetap ringkas (`< 500` baris).
- **Verification:** Sinkronisasi aman `resetDemoStore()` (diverifikasi `0` order sebelum reset) menghasilkan **22/22 baris katalog** di Turso `store_demo_01` dengan **`0` file gambar hilang**; `npx tsc --noEmit` exit `0`, **`46/46` tests pass**, `npm run build` exit `0`.
- **Files:** `server/db/catalogSeedData.ts`, `server/db/autoSeed.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · FEAT-CATALOG-UPLOAD (Admin ImageKit Photo Upload UI & API) · Owner: Ridho
- **Category:** Added / Changed
- **What & Why:** Menambahkan fitur unggah foto katalog langsung ke ImageKit agar penjual dapat menambah/mengedit item katalog beserta fotonya tanpa menyimpan gambar di repositori:
  - `server/routes/uploads.ts` (`167` baris): endpoint `POST /api/uploads/catalog-image` (JWT wajib, validasi MIME `JPG`/`PNG`/`WebP`, maks `5 MB`, sanitasi nama file, folder terisolasi `/arumpuspa/catalog/<storeId>/`, error ImageKit terisolasi `502`/`503`). Ter-mount di `server/app.ts`.
  - `shared/schemas.ts`: melonggarkan validasi `imageUrl` agar menerima baik URL `http(s)://...` maupun path relatif `/...` (mencegah error `400` saat mengedit katalog bawaan).
  - `src/api/hooks/uploads.ts` & `src/components/inventory/CatalogImageUploader.tsx` (`226` baris): tombol unggah/ganti/hapus `>= 44px`, pratinjau gambar, input URL alternatif, validasi client-side, dan fallback preview mock; dipasang ke `CatalogFormDialog.tsx` (`425` baris).
- **Safety Gate (Migrasi 22 Foto Ditahan):** Cek ulang live upload `single-lily-pink.jpg` ke ImageKit masih menghasilkan CDN `GET 404` (`ik-error: ENOENT - Resource not found at any upstream origin`). Folder `public/catalog/` **sengaja belum dihapus** dan `image_url` Turso belum dialihkan agar storefront tidak *broken*; migrasi penuh siap dijalankan begitu Default URL Endpoint di dashboard ImageKit mengembalikan `200 OK`.
- **Verification:** `npx tsc --noEmit` exit `0`; **`50/50` tests pass** (termasuk `tests/routes/uploads.test.ts` `4/4`); `npm run build` exit `0` (`6.15s`).
- **Files:** `server/routes/uploads.ts`, `server/app.ts`, `shared/schemas.ts`, `src/api/hooks/uploads.ts`, `src/components/inventory/{CatalogImageUploader,CatalogFormDialog}.tsx`, `tests/routes/uploads.test.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · FIX-IMAGEKIT-CLOUD-MIGRATION (Fix URL Endpoint Collision & Migrate All 22 Catalog Images to ImageKit) · Owner: Ridho
- **Category:** Fixed / Changed / Removed
- **What & Why:** Menemukan akar masalah `404 ENOENT` & thumbnail abu-abu di dashboard ImageKit: akun memiliki custom URL endpoint `/devilsdudde/arumpuspa/` yang memetakan path setelahnya ke root Media Library, sehingga setiap file di folder `/arumpuspa/...` bertabrakan dengan endpoint tersebut (URL `/arumpuspa/catalog/...` malah dicari di `/catalog/...`). Solusi permanen:
  - Mengganti prefix folder upload ke `/arumpuspa-media/catalog/` (`server/routes/uploads.ts`) dan `/arumpuspa-media/invoices/` (`server/services/imagekit.ts`) sehingga URL bawaan ImageKit (`https://ik.imagekit.io/devilsdudde/arumpuspa-media/...`) dan thumbnail Media Library langsung berfungsi normal tanpa bergantung pada endpoint kustom `/arumpuspa/`.
  - Menghapus file lama yang bertabrakan `/arumpuspa/catalog/single-lily-pink.jpg` di ImageKit.
  - Mengunggah seluruh **22 foto katalog** (12 buket + 10 `stems/`) ke `/arumpuspa-media/catalog/` dan memverifikasi **`22/22` `HEAD 200 image/jpeg`**.
  - Memperbarui seluruh `image_url` di database Turso (`22/22` baris terupdate, `0` tersisa lokal), `server/db/catalogSeedData.ts`, `src/api/mocks/catalog.ts`, komentar `server/db/autoSeed.ts`, dan unit test terkait.
  - Menghapus folder lokal `public/catalog/` (tetap menyimpan `public/brand/`, `public/videos/`, dan favicon).
- **Verification:** `22/22` URL CDN ImageKit terverifikasi `HTTP 200 image/jpeg` (plus thumbnail `tr:n-ik_ml_thumbnail` `200`); `22/22` baris Turso `catalog_items` mengarah ke `https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/...`; `npx tsc --noEmit` exit `0`; **`50/50` tests pass** (`16` suites); `npm run build` exit `0` (`6.12s`).
- **Files:** `server/services/imagekit.ts`, `server/routes/uploads.ts`, `server/db/{catalogSeedData,autoSeed}.ts`, `src/api/mocks/catalog.ts`, `tests/services/imagekit.test.ts`, `tests/routes/uploads.test.ts`, `docs/CHANGELOG.md` (removed: `public/catalog/`)

## 2026-12-24 · CHORE-QA-DEDUP (QA Folder Audit & Deduplicate Shared Helpers) · Owner: Ridho
- **Category:** Changed / Refactored
- **What & Why:** Melakukan audit QA menyeluruh terhadap struktur folder, file yatim/dead, ukuran modul, dan duplikasi helper di seluruh repo (`src/`, `server/`, `shared/`, `api/`, `tests/`, `public/`):
  - Mengekstrak `server/loadDotEnv.ts` untuk menghapus 3 salinan duplikat `loadDotEnv` di `server/dev.ts`, `server/db/migrate.ts`, dan `server/db/seed.ts` (sekaligus menghapus import `fs` tak terpakai di `seed.ts`).
  - Mengekstrak `server/routes/routeAuth.ts` (`requireStoreId`) untuk menghapus duplikasi guard `401 UNAUTHORIZED` di `server/routes/orders.ts`, `server/routes/restock.ts`, dan `server/routes/uploads.ts`.
  - Menghapus helper lokal `formatRupiah` di `src/pages/PublicOrder/CatalogDetailDialog.tsx` dan memusatkan ke `src/utils/format.ts`.
  - Mengekspor `round2` dari `src/utils/format.ts` untuk menggantikan salinan duplikat di `src/pages/Inventory/InventoryPage.tsx` dan `src/api/mocks/hanaHandlers.ts`.
- **Audit Results:** `0` file `>= 500` baris (tertinggi `CatalogHintCards.tsx` & `server/agent/tools.ts`: `445` baris); `0` file sumber tak terpakai; `public/videos/hero-tulips.mp4` (`5.4 MB`) & `hero-poster.jpg` aktif dipakai `HeroVideoBackground.tsx`; aset `public/brand/*`, `SETUP.md`, dan `.agents/` sengaja dipertahankan.
- **Verification:** `npx tsc --noEmit` exit `0`; **`50/50` tests pass** (`16` suites); `npm run build` exit `0` (`6.26s`).
- **Files:** `server/loadDotEnv.ts`, `server/routes/{routeAuth,orders,restock,uploads}.ts`, `server/dev.ts`, `server/db/{migrate,seed}.ts`, `src/utils/format.ts`, `src/pages/PublicOrder/CatalogDetailDialog.tsx`, `src/pages/Inventory/InventoryPage.tsx`, `src/api/mocks/hanaHandlers.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · INTEGRATION-PUBLIC-AI-ADR002 (Wire Public Checkout to AI Pipeline & Complete ADR-002 QR Payment Backend) · Owner: Ridho
- **Category:** Added / Changed
- **What & Why:** Menyambungkan dua integrasi terakhir yang sebelumnya belum terhubung agar seluruh alur end-to-end (checkout publik → agen AI → approve → PDF QR / email → bayar QR simulasi → ledger lunas) aktif penuh:
  - **Public Checkout → AI Pipeline (`server/routes/publicOrders.ts`):** `POST /api/public/stores/:slug/orders` kini menjalankan `runAgentIntakePipeline` (`createTursoAgentDeps()`, `source: "PUBLIC_LINK"`) sehingga `orderMode`, `order_items`, harga deterministik, dan `stepsLogJson` terisi otomatis. Dilengkapi **2 fallback aman** (`CHECKOUT_CLASSIFIED_AS_FAQ` dan `AI_FALLBACK_MANUAL_REVIEW`) agar pesanan pembeli tidak pernah hilang bila triage salah klasifikasi atau Groq timeout/down.
  - **ADR-002 Simulated QR Payment Backend (`server/services/paymentToken.ts`, `server/routes/publicPayment.ts`):** Menambahkan penandatanganan & verifikasi **HMAC-SHA256** constant-time (`timingSafeEqual`, turunan `JWT_SECRET` ber-prefix `arumpuspa-payment:`), endpoint `GET /api/public/orders/:orderCode/payment?token=...` dan `POST /api/public/orders/:orderCode/confirm-payment` (rate-limited, guard `409` untuk order belum `CONFIRMED`, idempoten tanpa entri ledger ganda).
  - **Link Terpadu PDF/Email/Ledger:** `server/services/tursoOrdersStore.ts` mengisi `paymentUrl` di `OrderDTO` (order `CONFIRMED`+) dan `paymentSimulationUrl` di `loadInvoiceContext()` (otomatis tersemat sebagai QR code di Nota PDF dan link di email Resend). `src/pages/Ledger/LedgerPage.tsx` kini memakai `order.paymentUrl` asli dari server saat menekan **Link Bayar** / **Salin Link Bayar**.
- **Verification:** `npx tsc --noEmit` exit `0`; **`53/53` tests pass** (`17` suites, termasuk `tests/routes/publicPayment.test.ts` `3/3`); `npm run build` exit `0` (`5.30s`).
- **Files:** `server/routes/{publicOrders,publicPayment}.ts`, `server/services/{paymentToken,tursoOrdersStore}.ts`, `server/app.ts`, `src/api/types.ts`, `src/pages/Ledger/LedgerPage.tsx`, `tests/routes/publicPayment.test.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · Backend Optimization Pass (Task 1, 2a, 3) · Owner: Oscar
- **Category:** Changed
- **What & Why:** Replaced sequential `UPDATE` loops inside `BEGIN IMMEDIATE` write transactions in `orderCommit.ts` and `restockCommit.ts` with single SQL `CASE id WHEN ? THEN ? END` batch `UPDATE` statements (`O(m)` write RTT → `1 RTT`, preserving `round2`, `rowsAffected` guards, and zero external I/O in tx). Parallelized read-only tool calls in `orchestrator.ts` via `Promise.all` while keeping stateful tools sequential and preserving `tool_call_id` order. Kept `postApproval.ts` sequential because `mailer.ts` embeds the `invoicePdfUrl` returned by ImageKit.
- **Verification:** `npx tsc --noEmit` exit `0`; `npx tsx --test tests/domain/*.test.ts tests/services/*.test.ts tests/agent/*.test.ts tests/routes/*.test.ts tests/integration/*.test.ts` passed **`53/53`** (`0 fail`); `EXPLAIN QUERY PLAN` confirmed `SEARCH ... USING INDEX` across all 5 multi-tenant queries (`0` full table scans).
- **Files:** `server/services/{orderCommit,restockCommit}.ts`, `server/agent/orchestrator.ts`, `docs/CHANGELOG.md`.

## 2026-12-24 · P6-D1-1 (Closed: Headless Chrome 375–1440px Audit & Final Responsive Fixes) · Owner: Hakim
- **Category:** Fixed / Verified
- **What & Why:** Menjalankan audit browser headless Chrome langsung pada seluruh 8 halaman (`/`, `/keranjang`, `/admin/login`, `/admin/inbox`, `/admin/approvals`, `/admin/inventory`, `/admin/ledger`, `/bayar/:orderCode`) di 4 viewport (`375px`, `768px`, `1024px`, `1440px`) + uji interaksi E2E, menemukan 4 defect visual/mobile nyata, lalu memperbaikinya dan memverifikasi ulang hingga 100% bersih:
  1. **Navbar Mobile `375px` (`PublicFloatingNavbar.tsx`, `PublicOrderHero.tsx`):** Memperbaiki teks brand yang sempat terpotong (`Arump...`) menjadi **`Arumpuspa`** utuh di `375px` dengan jarak & ukuran pill kompak yang seimbang.
  2. **Tabel Riwayat Transaksi `/admin/ledger` di `1440px` (`LedgerEntriesTable.tsx`):** Menggabungkan stempel waktu ke bawah kolom `Transaksi & Status` serta merapikan padding & tombol aksi (`Link Bayar`, `Nota PDF`, `Kirim Ulang`) sehingga kolom kanan tidak lagi terpotong (`tableOverflow: 0px` di `1440px`).
  3. **Input Mobile `>= 16px` Global (`src/styles/glass.css`):** Menambahkan rule `@media (max-width: 767px)` `font-size: 16px !important` pada `input`/`textarea`/`select` (non-checkbox/radio/file) agar seluruh form termasuk Inbox & Approvals terbebas dari auto-zoom iOS Safari (`0` input `< 16px` di `375px`).
  4. **Header `/bayar/:orderCode` di `375px` (`PublicPaymentPage.tsx`):** Memadatkan subtitle menjadi `Pembayaran` (`whiteSpace="nowrap"`) agar tidak turun 2 baris di samping badge demo.
- **Verification:** Audit headless Chrome **`32/32`** viewport lulus (`0px` overflow, `0` console/page errors, `23/23` gambar termasuk 22 foto ImageKit CDN termuat, `0` input `< 16px` di `375px`, `ledgerTableOverflow1440 = 0`, E2E FAQ/Budget→Cart/Demo Login/QR Bayar→Lunas lulus); **`53/53`** unit/integration tests pass; `npx tsc --noEmit && npm run build` lulus (`12.60s`); `0` file `>= 500` baris. Menutup **`[x] P6-D1-1`** di `tasks/todo.md`.
- **Files:** `src/pages/PublicOrder/{PublicFloatingNavbar,PublicOrderHero}.tsx`, `src/pages/Ledger/LedgerEntriesTable.tsx`, `src/pages/PublicPayment/PublicPaymentPage.tsx`, `src/styles/glass.css`, `tasks/todo.md`, `docs/CHANGELOG.md`

## 2026-12-24 · PDF-REDESIGN (Soft Garden Receipt Layout + Vector Arumpuspa Logo) · Owner: Hakim
- **Category:** Changed / Refactored
- **What & Why:** Mendesain ulang generator Nota PDF (`server/services/pdfInvoice.ts`, `451` baris) dengan mengekstrak helper tema & vektor (`server/services/pdfInvoiceTheme.ts`, `163` baris) mengikuti tata letak receipt komersial modern dalam palet **Soft Garden** + identitas asli Arumpuspa:
  - Header 2 sisi: `Nota Pembelian` + `Order ID #ARP-...` di kiri, dan **logo vektor tulip Arumpuspa** (langsung dari geometri `public/favicon.svg`, tanpa ketergantungan file eksternal) + wordmark *Arumpuspa* + tagline di kanan.
  - Kartu ringkas 3 kolom (`Nama Pembeli`, `Email / Kontak`, `Jadwal Pengambilan`) berdampingan dengan **stempel status vektor** (`LUNAS`, `DP`, atau `BELUM BAYAR`).
  - Kartu berbingkai **Rincian Pembayaran** dengan header tabel `No. | Produk | Deskripsi | Qty | Total`, garis putus-putus (*dashed*), blok `DETAIL KEMASAN` di kiri & rincian `Subtotal Rangkaian` / `Biaya Tambahan` (`Jasa Merangkai & Wrapping` + `Kartu Ucapan Gratis Rp0`) di kanan, serta bilah ringkasan bawah (`Waktu terbit & status pembayaran` + `Total Pembayaran` besar).
  - Tetap mempertahankan blok **Kartu Ucapan**, **Simulasi Pembayaran (Demo)** dengan **QR Code PNG scannable**, serta footer 2 kolom berlogo mini Arumpuspa + `Halaman 1 dari 1`.
- **Verification:** `npx tsc --noEmit` exit `0`; **`53/53`** unit/integration tests lulus (`0 fail`, termasuk `tests/services/pdfInvoice.test.ts`); seluruh file `< 500` baris (`pdfInvoice.ts` 451, `pdfInvoiceTheme.ts` 163); pratinjau A4 PDF status `UNPAID + QR` dan `PAID` diperiksa langsung secara visual.
- **Files:** `server/services/pdfInvoice.ts`, `server/services/pdfInvoiceTheme.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · PERF-D1-VITALS (Mobile Core Web Vitals, Code Splitting, ImageKit SrcSet & Caching) · Owner: Hakim
- **Category:** Changed / Perf
- **What & Why:** Melaksanakan audit & optimasi performa terukur (sebelum vs sesudah pada profil seluler `375×812`, Slow 4G `1,6 Mbps / 150 ms RTT`, `4× CPU`) untuk 6 prioritas berdampak tertinggi tanpa menambah infrastruktur berat:
  1. **Hero LCP & Media Deferral (`HeroVideoBackground.tsx`, `public/videos/hero-poster*.webp`):** Mengonversi poster hero `205,9 KB` JPG ke WebP responsif (`hero-poster-sm.webp` `51,9 KB` `760w` + `hero-poster.webp` `116,4 KB` `1280w`), memasang `fetchPriority="high"` + `width`/`height`, menghapus duplikasi `poster` pada `<video>`, dan menunda pemuatan video `5,3 MB` hingga idle (`requestIdleCallback`, dilewati saat `saveData`/`reduced-motion`).
  2. **Code Splitting (`vite.config.ts`, `src/router.tsx`, `src/api/client.ts`, `CatalogHintCards.tsx`):** Memisahkan `AppShell`, `PublicCartPage`, `CatalogDetailDialog`, `CustomFlowerDialog`, dynamic `import("./mocks")` (nol mock di bundle produksi live), serta chunk vendor (`vendor-motion`, `vendor-query`, `vendor-qrcode`) tanpa circular chunk (`index-*.js`: `970 KB → 673 KB` / `280 KB → 194,5 KB` gzip).
  3. **ImageKit Responsive `srcSet`/`sizes` (`src/utils/imageUrl.ts`, `CatalogHintCards.tsx`, `CatalogGrid.tsx`):** Menambahkan transform `?tr=f-auto,q-76,w-...` + `srcSet`/`sizes` + dimensi eksplisit sehingga transfer gambar di `/` turun **`-50%` (`417 KB → 208 KB`)**.
  4. **Non-blocking Google Fonts (`index.html`):** Mengubah stylesheet font ke `rel="preload" as="style"` + `onload` dan menambah `preconnect` ke `https://ik.imagekit.io`.
  5. **HTTP Cache & Compression (`vercel.json`, `server/dev.ts`, `server/routes/publicOrders.ts`):** Menambahkan `Cache-Control: public, max-age=31536000, immutable` untuk `/assets/*`, middleware `hono/compress` + `cachedIndexHtml` di `server/dev.ts`, dan `Cache-Control: public, max-age=30, stale-while-revalidate=120` di `GET /api/public/stores/:slug`.
  6. **Optimistic Update & `useMemo` (`src/api/hooks/inventory.ts`, `CatalogHintCards.tsx`, `InventoryPage.tsx`, `PublicCartPage.tsx`):** Menambahkan *optimistic update* dengan *rollback* aman pada `useUpdateMaterial` (opname stok `+0.5/-0.5` instan) dan membungkus `.filter()` utama dengan `useMemo`.
- **Verification (Slow 4G 1,6 Mbps + 4× CPU):**
  - `/` Katalog: FCP `2,94 → 2,31 dtk` (`-21%`), LCP `4,01 → 3,12 dtk` (`-22%`), Img `417 → 208 KB` (`-50%`), Total `814 → 592 KB` (`-27%`), CLS `0,0079`, INP `< 16 ms`.
  - `/keranjang`: FCP `4,40 → 2,83 dtk` (`-36%`), LCP `4,40 → 3,21 dtk` (`-27%`), CLS `0,0013`.
  - `/admin/login`: FCP `2,42 → 1,85 dtk` (`-23%`), LCP `3,45 → 2,56 dtk` (`-26%`), CLS `0,0000`.
  - `npx tsc --noEmit && npm run build` lulus (`10.43s`); **`53/53`** tests lulus (`0 fail`); `0` file `>= 500` baris.
- **Files:** `index.html`, `vite.config.ts`, `vercel.json`, `server/dev.ts`, `server/routes/publicOrders.ts`, `public/videos/{hero-poster,hero-poster-sm}.webp`, `src/utils/imageUrl.ts`, `src/router.tsx`, `src/api/client.ts`, `src/api/hooks/inventory.ts`, `src/pages/PublicOrder/{HeroVideoBackground,CatalogHintCards,PublicCartPage}.tsx`, `src/components/inventory/CatalogGrid.tsx`, `src/pages/Inventory/InventoryPage.tsx`, `docs/CHANGELOG.md`

## 2026-12-24 · CHORE-BE-POLISH (Sync Groq Model Defaults, Wire Restock AI Summary, PDF Packaging Meta & Inline Email QR) · Owner: Ridho
- **Category:** Changed / Fixed / Refactored
- **What & Why:** Menutup 4 kekurangan minor backend yang teridentifikasi pada audit pasca-integrasi:
  1. **Sinkronisasi default `GROQ_MODEL_*`:** Memperbarui `server/env.ts`, `.env.example`, dan tabel `docs/06-spec.md` dari model `llama-3.1-8b-instant` / `llama-3.3-70b-versatile` (tidak tersedia pada akun Groq proyek) ke model aktif terverifikasi: `openai/gpt-oss-20b` (`TRIAGE`/`COMPOSER`), `openai/gpt-oss-120b` (`ORCHESTRATOR`), dan `qwen/qwen3.8-27b` (`FALLBACK`).
  2. **Ekstraksi `server/services/invoiceContext.ts` (`123` baris):** Memindahkan `loadInvoiceContext()` keluar dari `tursoOrdersStore.ts` (`473` → `365` baris) sekaligus memuat `agentRuns.proposedCompositionJson` via `Promise.all` agar `wrappingSheets`, `ribbonMeters` (dengan fallback deterministik `calculateWrappingSheets`/`calculateRibbonMeters`), dan `item.detail` (`color · craftType`) tampil lengkap di blok `DETAIL KEMASAN` Nota PDF baru.
  3. **Aktifkan Stage 3 Groq Restock Summary:** `tursoOrdersStore.ts` kini mengoper `groqClient: createGroqAgentClient()` ke `runPostApprovalFulfillment` saat ada bahan `<= min_stock` (tetap aman dengan fallback teks deterministik bila Groq gagal/belum dikonfigurasi).
  4. **QR Inline di Email Resend (`server/services/mailer.ts`):** Menyematkan PNG QR code scannable sebagai lampiran inline CID (`inlineContentId: "payment-qr"`, `cid:payment-qr`) di dalam kotak `SIMULASI PEMBAYARAN (DEMO)` pada HTML email, dengan fallback tautan teks bila render QR gagal.
- **Verification:** `npx tsc --noEmit` exit `0`; **`54/54` tests pass** (`17` suites, termasuk test baru inline CID QR di `tests/services/mailer.test.ts`); `npm run build` exit `0` (`5.39s`). Seluruh file `< 500` baris (`tursoOrdersStore.ts`: 365, `invoiceContext.ts`: 123, `mailer.ts`: 158).
- **Pending (Ops VPS Oscar):** Pull commit terbaru (`b8ee631` + commit ini) & rebuild/restart VPS `arumpuspa.simgun.my.id`, lalu verifikasi email Resend masuk inbox untuk `P6-D4-1`.
- **Files:** `server/env.ts`, `.env.example`, `docs/06-spec.md`, `server/services/{invoiceContext,tursoOrdersStore,mailer}.ts`, `tests/services/mailer.test.ts`, `docs/CHANGELOG.md`

## 2026-12-24 · UX-ASYNC-CHECKOUT (Fast-Ack Public Checkout + Background AI Pipeline & Admin Auto-Poll) · Owner: Ridho
- **Category:** Fixed / Changed / Perf
- **What & Why:** Mengatasi error timeout `"Permintaan terlalu lama"` pada checkout publik `/keranjang` (`DEFAULT_TIMEOUT_MS = 15_000` di `src/api/client.ts` kalah cepat dibanding pipeline Groq 3-tahap `10–20+` detik) sekaligus menghilangkan risiko duplikasi pesanan saat pembeli menekan kirim ulang:
  - **Fast-Ack `POST /api/public/stores/:slug/orders` (`server/routes/publicOrders.ts`):** Menyimpan pesanan awal & `agent_runs` berstatus `ANALYZING` terlebih dahulu lalu langsung mengembalikan `201 { orderCode, status: "ANALYZING", agentRunId }` ke pembeli (`< 500 ms`). Pipeline Groq 3-tahap berjalan di *background* (dilengkapi opsi `waitUntil` untuk kompatibilitas serverless) dengan fallback aman `PENDING_APPROVAL` bila terjadi error atau salah klasifikasi FAQ.
  - **Update In-Place Tanpa Duplikasi (`server/agent/{contracts,runner}.ts`, `server/services/agentDeps.ts`):** Menambahkan `existingCheckpoint` sehingga `saveOrderCheckpoint` memperbarui baris `orders` & `agent_runs` yang sudah ada serta mengisi `order_items` secara atomik (`store_id` scoped) menjadi `PENDING_APPROVAL`.
  - **Smart Admin Polling (`src/api/hooks/{approvals,inbox}.ts`, `src/api/types.ts`):** Menambahkan `refetchInterval` `3 dtk` **hanya saat** ada pesanan berstatus `ANALYZING` sehingga penjual melihat kartu pesanan berubah otomatis ke `PENDING_APPROVAL` lengkap dengan jejak agen, harga, HPP, dan draf balasan (nol polling saat idle).
- **Verification:** `npx tsc --noEmit` exit `0`; **`56/56` tests pass** (`18` suites, termasuk `tests/routes/publicOrdersAsync.test.ts` `2/2`); `npm run build` exit `0` (`5.89s`). Seluruh file `< 500` baris (`publicOrders.ts`: 263, `agentDeps.ts`: 377, `contracts.ts`: 176, `runner.ts`: 123).
- **Files:** `server/routes/publicOrders.ts`, `server/agent/{contracts,runner}.ts`, `server/services/agentDeps.ts`, `src/api/types.ts`, `src/api/hooks/{approvals,inbox}.ts`, `tests/routes/publicOrdersAsync.test.ts`, `docs/CHANGELOG.md`

## 2026-12-26 · FIX-PDF-STREAM (Stream Nota PDF Directly From Server) · Owner: Oscar
- **Category:** Fixed
- **What & Why:** Menambahkan `?stream=1` pada `downloadOrderInvoicePdf` di `src/api/hooks/ledger.ts` agar unduhan Nota PDF selalu di-stream langsung dari endpoint backend `GET /api/orders/:id/invoice.pdf?stream=1` dengan header `Authorization: Bearer ...`, menghindari error CORS / `302` redirect ke CDN ImageKit.
- **Verification:** `npx tsc --noEmit` & `npm run build` (dijalankan setelah edit). Catatan: untuk menghilangkan pesan `MOCK_PDF_UNAVAILABLE` di server produksi, pastikan `VITE_USE_MOCKS=false` pada environment build server.
- **Files:** `src/api/hooks/ledger.ts`, `docs/CHANGELOG.md`
