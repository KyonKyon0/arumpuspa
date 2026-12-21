# Engineering & Coding Conventions — Arumpuspa

- **Versi:** 1.0
- **Tanggal:** 2026-12-21
- **Status:** Approved
- **Penulis:** Tim Produk & Engineering
- **Referensi:** [project-context.md](./project-context.md), [04-prd.md](./04-prd.md), [05-design.md](./05-design.md), [06-spec.md](./06-spec.md)

---

## TL;DR

Dokumen ini merangkum aturan implementasi teknis, batasan arsitektur, dan paket serah terima (*handoff*) agar **3 Web Developers** dan *coding agent* dapat membangun **Arumpuspa** secara paralel, konsisten, dan aman dalam tenggat ketat menuju **6 Januari 2027 (Code Freeze)**. Seluruh kode berada pada satu repositori **Vite + Hono (Vercel)** dengan **Turso + Drizzle ORM**, **Chakra UI v3 + Motion** (*Soft Garden*), **Groq API** (*3-stage multi-model routing*), **ImageKit.io**, dan **Resend**.

---

## 1. Isi Paket Handoff (`./handoff/`)

Salin isi folder `./handoff/` ke root repositori kode aplikasi yang terpisah:

| File | Tujuan |
|---|---|
| `handoff/AGENTS.md` | Instruksi wajib untuk *coding agent* di repositori aplikasi (arsitektur, batasan file, *git safety*, isolasi `store_id`, dan aturan UI). |
| `handoff/schema.sql` | DDL SQL siap eksekusi untuk Turso (libSQL / SQLite) berisi 10 tabel, *constraints*, dan indeks. |
| `handoff/theme.ts` | Konfigurasi `createSystem` **Chakra UI v3** dengan palet **Soft Garden** terverifikasi WCAG AA. |
| `handoff/SETUP.md` | Panduan inisialisasi proyek, daftar dependensi, konfigurasi `.env`, *local proxy*, dan *deployment* terpadu di Vercel. |

---

## 2. Prinsip Arsitektur & Batasan Wajib

1. **Kepatuhan Penuh pada Spesifikasi:**
   - Dilarang menambah fitur di luar daftar *Must-Have* ([03-scope.md](./03-scope.md) & [04-prd.md](./04-prd.md)) sebelum 5 pilar utama lulus seluruh skenario uji `TS-01`–`TS-12`.
   - Perubahan skema database atau kontrak API wajib disepakati seluruh tim terlebih dahulu.
2. **Modularitas & Keterbacaan (`< 500` baris/file):**
   - Satu file maksimal 500 baris; satu file satu tanggung jawab.
   - Pisahkan tegas lapisan: `src/` (UI), `server/routes/` (HTTP controller), `server/domain/` (aturan bisnis deterministik murni), `server/agent/` (orkestrasi Groq multi-model), `server/services/` (transaksi DB, PDF, ImageKit, Resend), dan `shared/` (skema Zod bersama).
3. **Zero LLM Math (Determinisme Penuh):**
   - LLM (`groq-sdk`) hanya dipakai untuk klasifikasi intent, ekstraksi struktur, pemilihan *tool* adaptif, dan penyusunan bahasa balasan.
   - Seluruh hitungan stok pecahan (`0,5 lembar` + 15% *waste buffer*), satuan *bundle*, HPP (30% bahan / 70% jasa + overhead `Rp2.500`), laba, dan slot **wajib** berasal dari fungsi murni di `server/domain/`.
4. **Human-in-the-Loop & Transaksi Atomik:**
   - Tidak boleh ada aksi permanen (ubah stok, kunci slot, tulis `ledger_entries`, kirim email Nota) sebelum endpoint `POST /api/orders/:id/approve` dipanggil oleh penjual terautentikasi.
   - `Non-Catalog Lock` wajib ditegakkan di frontend **dan** backend (`409 Conflict`).
   - Pasca-*Approve* menggunakan `db.transaction`; kegagalan upload ImageKit atau kirim email Resend **tidak** boleh membatalkan pesanan yang sudah `CONFIRMED`.
5. **Isolasi Multi-Tenant Ketat (`store_id`):**
   - Setiap query operasional Turso wajib memfilter `store_id` yang diambil dari token sesi terverifikasi (bukan dari body/query request).
   - Data milik toko lain mengembalikan `404` (bukan membocorkan eksistensi ID).
6. **Gunakan Pustaka Siap Pakai (No Reinvention):**
   - UI wajib menggunakan **Chakra UI v3** (`src/theme.ts`), **Lucide React** (tanpa emoji sebagai ikon UI), dan **Motion (`motion/react`)** dalam `<MotionConfig reducedMotion="user">`.
   - Dilarang memasang atau mencampur **Tailwind CSS**.
7. **Keamanan, Data Sintetis, & Kepatuhan Kompetisi:**
   - Dilarang menjalankan `git push` otomatis tanpa persetujuan eksplisit pengembang.
   - Dilarang menulis *API key* atau rahasia apa pun ke repositori publik maupun kode *client*.
   - Seluruh *seed* data demo, skenario preset, tangkapan layar, dan pengujian wajib menggunakan **100% data sintetis/fiktif**.
   - Siapkan `README.md` publik lengkap 9 bagian wajib serta deklarasi penggunaan alat bantu AI & daftar lisensi dependensi utama.

---

## 3. Rencana Eksekusi Paralel (16 Hari Menuju Code Freeze 6 Jan 2027)

| Periode | Target Utama |
|---|---|
| **22–24 Des** | *Bootstrap* repo terpadu (Vite + Hono + Turso + Chakra v3), eksekusi `schema.sql` & `seed.ts`, auth (`/auth/*`, `1-Click Demo`, `Daftar Toko Baru` + *auto-seed*), dan `server/domain/*` deterministik. |
| **25–28 Des** | Orkestrasi Groq 3-stage (`triage`, `orchestrator` + fallback, `composer`), `POST /api/webhooks/chat-intake`, `/order/:storeSlug`, `/inbox` + *Live Agent Reasoning Log*, dan `/approvals` + *Non-Catalog Lock*. |
| **29 Des – 1 Jan** | Transaksi atomik `orderCommit`, **PDF Nota + ImageKit + Resend**, **Draf Restock HITL ke-2**, `/inventory`, `/ledger`, *Reset Data Demo*, dan *deploy* produksi Vercel. |
| **2–6 Jan** | Eksekusi `TS-01`–`TS-12`, verifikasi domain Resend & *smoke test* lintas perangkat (`375px`–`1440px`), perekaman video *one-take* (90 detik–3 menit), finalisasi Proposal Teknis (maks. 10 hal isi), Poster 4:5 + QR Code, dan Surat Orisinalitas. |

---

## 4. Out of Scope

- Pemasangan Tailwind CSS, Next.js, atau server backend terpisah di luar proyek Vercel terpadu.
- Konfigurasi server `n8n` sebagai prasyarat jalannya fitur inti (opsional di `/workflows` setelah seluruh *Must-Have* stabil).
- Fitur di luar PRD (`RBAC`, *billing* SaaS, *payment gateway*, *dark mode*, *Meta Instagram Messaging API*).
