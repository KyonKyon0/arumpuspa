# Scope & MVP Definition — Arumpuspa

- **Versi:** 1.2
- **Tanggal:** 21 Desember 2026
- **Status:** Approved
- **Penulis:** Tim Produk
- **Referensi:** [project-context.md](./project-context.md), [01-discovery.md](./01-discovery.md)

---

## 1. TL;DR

Dengan sisa waktu **16 hari** menuju batas *code freeze* (6 Januari 2027), tim menetapkan *appetite* pengembangan efektif selama **11–12 hari kerja (3 Web Developers)** dan menyisakan **4–5 hari terakhir** untuk QA, pembuatan video demonstrasi *one-take*, proposal teknis, dan poster. Ruang lingkup MVP dikunci pada **5 pilar *Must-Have*** yang membangun *Agentic Operations Copilot* berarsitektur **B2B Multi-Store Ringan** (*isolated per `store_id`*), dilengkapi **Public Store Order Link (`/order/[storeSlug]`)** agar pembeli dapat memesan langsung tanpa penjual harus menyalin chat berulang kali, **Pure Code Backend + Direct LLM API (3-Stage Multi-Model Routing)** sebagai mesin utama, **Email API** sebagai jalur pengiriman Nota/Bukti Pengambilan PDF nyata, serta menempatkan integrasi **`n8n` + WhatsApp Bisnis sebagai konektor opsional (*Should-Have*)** di luar jalur kritis.

---

## 2. Konteks, Appetite, & Business Case Ringkas

### 2.1 Appetite & Batas Waktu (*Fixed Time, Variable Scope*)
- **Total sisa waktu:** 16 hari (21 Desember 2026 – 6 Januari 2027 pukul 23.59 WIB).
- **Alokasi waktu:**
  - **21–22 Des (1–2 hari):** Finalisasi PRD, panduan desain UI/UX, spesifikasi teknis, dan paket handoff pengembangan.
  - **22 Des – 1 Jan (~11 hari efektif):** Implementasi kode, integrasi AI Agent & database, serta *deployment* produksi oleh 3 Web Developers.
  - **2–6 Jan (5 hari terakhir):** *End-to-end QA*, *bug fixing*, perekaman video demonstrasi *one-take* (90 detik – 3 menit), penyusunan Proposal Teknis (maks. 10 halaman isi), dan desain Poster 4:5.
- **Prinsip eksekusi (*Circuit Breaker*):** Memotong keluasan fitur (*breadth*), bukan kualitas (*quality*). Karena waktu pengembangan efektif ketat (~11–12 hari), seluruh fitur *Should-Have* (`n8n`, kalender visual, filter tambahan) **baru boleh dimulai setelah 5 pilar *Must-Have* teruji *end-to-end*** di lingkungan produksi.

### 2.2 Evaluasi Business Case Ringkas (Dampak Ekonomi & Skalabilitas B2B)
- **Urgensi & Masalah Pasar:** Pelaku usaha mikro buket bunga dan *custom gift* berbasis media sosial memproses pesanan tidak terstruktur secara manual di tengah keterbatasan stok bahan dan waktu produksi. Ketidakakuratan hitung HPP pada pesanan *custom budget* maupun *non-catalog* langsung menggerus margin usaha.
- **Nilai Skalabilitas B2B Multi-Store:** Dengan merancang arsitektur *multi-tenant* ringan (`store_id`), produk tidak terikat pada satu toko saja, melainkan dapat langsung digunakan oleh berbagai UMKM *custom gift* (buket bunga, hampers, kado wisuda) dengan katalog, stok bahan, dan target margin masing-masing.
- **Model Dampak Terukur (`[ASUMSI]` target evaluasi):**
  - Memangkas waktu pemrosesan 1 pesanan *custom* (baca chat → cek stok & slot → hitung HPP → terbitkan nota) dari ~10–15 menit manual menjadi **< 60 detik**.
  - Menjamin **100% akurasi hitung HPP dan stok** (komputasi deterministik di backend) dan **0 aksi permanen tanpa persetujuan penjual**.
- **Willingness to Pay (`[ASUMSI]`):** Pelaku mikro pemula sensitif biaya; model *freemium* (gratis untuk kuota order dasar, berbayar ringan Rp29.000–Rp49.000/bulan untuk kuota tinggi & integrasi WA otomatis) menjadi arah monetisasi pasca-kompetisi.

---

## 3. Matriks Evaluasi Praktikal RICE & Cost-Benefit

Evaluasi seluruh kandidat fitur dilakukan secara kualitatif dengan mempertimbangkan jangkauan pengguna (*Reach*), dampak terhadap nilai inti & rubrik (*Impact*), keyakinan bukti (*Confidence*), serta beban usaha dan risiko teknis (*Effort & Risk*).

| Fitur Kandidat | Reach (Jangkauan) | Impact (Dampak Nyata) | Confidence (Keyakinan Bukti) | Effort & Risiko Teknis | Keputusan Scope |
|---|---|---|---|---|---|
| **B2B Multi-Store Ringan** (`store_id`, 1-Click Demo Login, Daftar Toko Baru + *auto-seed* template) | Tinggi — memungkinkan toko buket/*custom gift* mana pun langsung mencoba dan memakai sistem. | Tinggi — menaikkan nilai skalabilitas B2B sekaligus menjamin kemudahan pengujian mandiri (*smoke test*). | Tinggi — kebutuhan B2B jelas dan solusi *auto-seed* mengatasi risiko *cold start*. | Rendah–Sedang — tambahan kolom `store_id` & auth ringan tanpa kompleksitas RBAC/billing. | **Must-Have** |
| **Public Store Order Link (`/order/[storeSlug]`)** | Tinggi — setiap toko mendapat tautan publik untuk dipasang di bio media sosial atau dibagikan ke pembeli. | Tinggi — menghilangkan friksi *copy-paste* manual, menangkap email pembeli untuk pengiriman Nota PDF, dan memperkuat konsep B2B Multi-Store. | Tinggi — P1 menerima order dari DM Instagram sehingga tautan bio sangat sesuai alur nyata. | Rendah — satu halaman publik ringan yang mengirim ke endpoint *intake* yang sama. | **Must-Have** |
| **DM/WA Chat Intake & Simulator (3 Preset) + Adaptive AI Agent Loop (Pure Code)** | Tinggi — menyentuh seluruh alur penerimaan pesanan dari DM IG maupun WA. | Sangat Tinggi — inti pembuktian *reasoning*, *task decomposition*, dan *tool calling* adaptif. | Tinggi — P1 membuktikan order masuk via DM IG tidak terstruktur. | Sedang — 100% kode TypeScript di Vercel (OpenRouter/Gemini Function Calling), risiko server mati rendah. | **Must-Have** |
| **3 Mode Order (`PACKAGE`, `CUSTOM_ITEM`, `CUSTOM_BUDGET`) + Non-Catalog Lock** | Tinggi — mencakup seluruh pola pemesanan pada katalog buket nyata. | Sangat Tinggi — membedakan produk secara tajam dari POS/CRUD biasa, termasuk validasi margin & substitusi stok. | Tinggi — seluruh aturan divalidasi dari katalog nyata dan wawancara P1 (*non-catalog* sering terjadi). | Sedang — membutuhkan logika deterministik yang rapi & teruji di backend. | **Must-Have** |
| **Stok Pecahan + 15% Waste Buffer + Kapasitas Slot (`craft_minutes`)** | Tinggi — berlaku pada setiap transaksi buket yang memakai kertas wrapping & bahan terbatas. | Tinggi — menjawab keluhan stok terbatas (P1) dan mencegah *overbooking* hari sibuk. | Sedang–Tinggi — stok terbatas terkonfirmasi P1; *waste buffer* 15% adalah `[ASUMSI]` operasional yang masuk akal. | Sedang — dikelola secara deterministik dengan tipe `Decimal` di PostgreSQL. | **Must-Have** |
| **Human-in-the-Loop (HITL) Decision Gate** (`PENDING_APPROVAL`, Approve/Edit/Reject, Non-Catalog Lock) | Tinggi — setiap pesanan wajib melewati gerbang persetujuan penjual. | Sangat Tinggi — inti kolaborasi manusia–AI sebelum aksi finansial/stok permanen. | Tinggi — kebutuhan bisnis autentik agar penjual tidak rugi/overbooking. | Rendah–Sedang — state machine eksplisit di DB + UI kartu keputusan yang jelas. | **Must-Have** |
| **Post-Approval: Atomic Ledger + Nota PDF + Kirim Email Receipt (Resend) + Draf Restock HITL ke-2** | Tinggi — menyelesaikan masalah pembukuan, nota pengambilan bunga, dan peringatan stok habis. | Sangat Tinggi — membuktikan eksekusi aksi nyata (*DB write*, generate PDF, *external Email API*) + alur proaktif *restock*. | Sedang–Tinggi — pembukuan/nota adalah `[ASUMSI]` *pain* tambahan; pengiriman email jadi bukti pengambilan yang konkret. | Sedang — transaksi Prisma + library PDF + Resend API (gratis, stabil, setup cepat). | **Must-Have** |
| **Integrasi Opsional `n8n` + WhatsApp Bisnis (Webhook Bridge & `/workflows/*.json`)** | Sedang — berguna untuk toko yang menerima order via WA Bisnis aktif. | Sedang — memberi nilai tambah jalur otomatisasi WA tanpa mengorbankan kestabilan aplikasi utama. | Sedang — P1 memakai DM IG, namun sebagian UMKM lain memakai WA Bisnis. | Tinggi — butuh hosting Docker self-hosted di luar Vercel dan rawan gangguan koneksi WA. | **Should-Have** *(Opsional, di luar jalur kritis)* |
| **Kalender Visual Slot Produksi & Custom Kapasitas Tanggal Khusus** | Sedang — berguna saat musim wisuda atau jadwal ujian penjual. | Sedang — mempermudah pengelolaan kuota harian secara visual. | Sedang — `[ASUMSI]` dari konteks penjual mahasiswa. | Rendah–Sedang — dapat dimulai dari tabel tanggal sederhana terlebih dahulu. | **Should-Have** |
| **Ekspor Laporan Pembukuan ke CSV** | Sedang — membantu rekap bulanan di luar aplikasi. | Rendah–Sedang — tambahan kenyamanan tanpa mengubah nilai inti agen AI. | Rendah (`[ASUMSI]`) — belum ada bukti mendesak dari responden. | Rendah — fitur utilitas cepat jika waktu tersisa. | **Could-Have** |
| **Direct Instagram Messaging API (Meta App Review)** | Tinggi — secara ideal menarik DM IG langsung. | Tinggi di jangka panjang, namun sangat berisiko untuk MVP 18 hari. | Tinggi — P1 menggunakan DM IG. | Sangat Tinggi — proses *App Review* Meta lama & menghambat pengujian mandiri juri. | **Won't-Have (MVP)** *(Masuk Roadmap)* |
| **Multi-Staff RBAC, Billing Langganan SaaS, & Payment Gateway Otomatis** | Rendah untuk UMKM *one-man show*. | Rendah untuk MVP awal — hanya menambah friksi operasional dan UI. | Rendah — target utama adalah usaha mikro 1 orang. | Tinggi — menyita waktu pengembangan dan menambah risiko bug saat demo. | **Won't-Have (MVP)** *(Masuk Roadmap)* |

---

## 4. Batasan MVP (MoSCoW)

### Must-Have (5 Pilar Wajib — Harus 100% Stabil Sebelum H-5)
1. **Multi-Store Access & Zero-Friction Onboarding (B2B Ringan):**
   - Isolasi data per toko (`stores` + `store_id` di seluruh entitas).
   - Halaman akses dengan **1-Click Demo Login** (masuk ke toko demo berdata sintetis siap pakai) dan **Daftar Toko Baru** (*auto-seed* template katalog & stok buket standar yang bisa diedit).
   - Halaman manajemen dasar Stok Bahan (`lembar`, `meter`, `batang`, `gram`, `pcs`) dan Katalog Produk.
2. **Multi-Channel Order Intake (`/order/[storeSlug]`, Paste DM/WA, Simulator) & Adaptive AI Agent Engine (Pure Code Multi-Model Routing):**
   - **Public Store Order Link (`/order/[storeSlug]`):** Halaman pemesanan publik unik per toko (untuk dipasang di bio Instagram) di mana pembeli menulis pesanan bebas seperti chat, mengisi nama & email (untuk Nota PDF), serta memilih waktu pengambilan. Pesanan langsung masuk ke *Inbox* penjual dan memicu AI Agent otomatis tanpa perlu *copy-paste*.
   - Antarmuka *Inbox* untuk menempel pesan chat bebas (*paste*), menjalankan **3 Skenario Preset Simulator** *(Custom Budget 80k, Paket 50k Full Crochet margin tipis, Request Bunga Non-Katalog)*, serta menerima payload via endpoint webhook standar `POST /api/webhooks/chat-intake`.
   - **Pemecahan Multi-Model di Kode Backend (1 API Key OpenRouter + *Fallback Model*)** agar beban kerja AI ringan, cepat, hemat token, dan minim halusinasi:
     - **Tahap 1 — Fast Triage / Classifier** *(model ringan, mis. `gemini-2.5-flash-lite`)*: menyaring cepat apakah pesan berupa FAQ/sapaan biasa atau permintaan pesanan buket.
     - **Tahap 2 — Reasoning & Tool-Calling Orchestrator** *(model penalaran, mis. `gemini-2.5-flash`)*: mengekstrak detail pesanan dan menjalankan *adaptive tool calling loop* sesuai mode pesanan dan kondisi stok (termasuk mencari substitusi bahan jika stok kosong).
     - **Tahap 3 — Reply & Restock Composer** *(model ringan, mis. `gemini-2.5-flash-lite`)*: menyusun draf balasan DM/WA yang ramah sesuai konteks toko serta ringkasan draf belanja *restock*.
   - Panel **Live Agent Reasoning Log** yang menampilkan setiap tahap model (nama model + durasi ms), langkah *tool calling*, dan input/output ringkas dari tabel `agent_runs`.
3. **Deterministic Business Rules Engine:**
   - Validasi 3 mode pesanan (`PACKAGE`, `CUSTOM_ITEM` min. 2 bunga & dukungan satuan *bundle* seperti 4 stem/pack, `CUSTOM_BUDGET` racikan otomatis sesuai anggaran & stok siap).
   - Perhitungan stok & HPP **100% deterministik di kode backend**: pemakaian `wrapping_paper` (presisi `0,5 lembar` + 15% *waste buffer* + peringatan `LOW_STOCK_SCRAP_CHECK`), pemisahan struktur biaya merangkai (30% bahan kemasan / 70% jasa) + *overhead* kemasan tetap (`Rp2.500/order`), serta pengecekan kapasitas produksi harian (`craft_minutes` & `max_bouquets`).
4. **Human-in-the-Loop (HITL) Approval Gate:**
   - Agen berhenti pada status `PENDING_APPROVAL` dan menampilkan **Decision Card** (rincian racikan vs permintaan, HPP vs harga jual vs laba bersih Rp & %, status stok & slot, peringatan anomali, serta editor draf balasan chat).
   - Kunci pengaman **Non-Catalog Lock**: tombol *Approve* terkunci otomatis jika ada bunga di luar katalog sampai penjual mengisi harga & estimasi waktu pengerjaan.
   - Aksi penjual: **Approve**, **Edit & Approve** (ubah harga/komposisi/balasan), atau **Reject** (tanpa memotong stok/pembukuan).
5. **Post-Approval Execution (Atomic Ledger, Nota PDF, Email Receipt, & Proactive Restock):**
   - Transaksi database atomik saat *Approve*: ubah status order menjadi `CONFIRMED`, potong stok bahan, kunci slot produksi, dan catat entri `REVENUE` & `COGS_HPP` ke `ledger_entries`.
   - Generate **Nota/Bukti Pengambilan Bunga PDF** yang dapat diunduh + **kirim otomatis ke email pembeli via Resend API** (dilengkapi fallback salin draf balasan DM/WA jika pembeli tidak memberikan email).
   - Pemicu proaktif **Draf Restock (HITL Gate ke-2)**: jika pemotongan stok membuat bahan turun `<= min_stock`, agen otomatis menyusun daftar belanja *restock* + estimasi biaya dan menunggu persetujuan penjual sebelum dicatat sebagai `RESTOCK_EXPENSE`.

### Should-Have (Dikerjakan Hanya Jika 5 Pilar Must-Have Sudah Stabil)
- **Integrasi Opsional `n8n` + WhatsApp Bisnis:** Menyediakan template workflow `/workflows/*.json` dan dukungan *outbound callback webhook* sebagai opsi integrasi tambahan untuk toko yang memakai WA Bisnis, tanpa mengganggu operasional *Pure Code* utama.
- **Pengaturan Kapasitas Tanggal Khusus:** Form sederhana untuk mengubah batas harian pada tanggal tertentu (misal hari ujian atau musim wisuda).
- **Filter Status Pembayaran (`UNPAID` / `DP` / `PAID`)** pada halaman pembukuan.

### Could-Have (Bonus Jika Ada Waktu Sisa)
- Ekspor ringkasan pembukuan bulanan ke format CSV.
- Penambahan 1 skenario preset simulator ke-4 (misal *Stok Wrapping Habis → Substitusi Otomatis*).

### Won't-Have (Eksplisit Dipotong dari MVP — Masuk Roadmap)
- Integrasi langsung *Instagram Messaging API* (Meta Developer App Review).
- Multi-karyawan / manajemen peran (*RBAC*) di dalam satu toko.
- Pembayaran langganan SaaS otomatis dan *payment gateway* pelanggan.
- Aplikasi *native mobile* (Android/iOS) atau *desktop*.
- Pelacakan stok bahan habis pakai mikro (lem tembak, selotip, tusuk) per tetes/buah.

---

## 5. Keputusan Penting & Opsi yang Ditolak

| Keputusan | Alasan | Opsi yang Ditolak | Pengambil Keputusan |
|---|---|---|---|
| **Menambahkan *Public Store Order Link* (`/order/[storeSlug]`) sebagai pintu masuk utama bersama *Paste/Simulator*** | Mengurangi kewajiban penjual menyalin chat DM manual, menangkap alamat email pembeli secara alami untuk pengiriman Nota PDF, dan membuat nilai B2B Multi-Store terlihat konkret. | Mewajibkan penjual menyalin setiap pesan DM secara manual tanpa tautan pesanan mandiri. | Tim Produk |
| **Orkestrasi AI utama: Pure Code Backend + Direct LLM API (OpenRouter/Gemini), dengan `n8n` sebagai opsi konektor sekunder** | Menjamin aplikasi 100% hidup di Vercel tanpa *single point of failure* VPS/Docker, menjaga kepemilikan kode penuh di repositori publik, serta tetap membuka jalur integrasi WA Bisnis bagi toko yang memakai `n8n`. | Menjadikan self-hosted `n8n` sebagai *orchestrator* wajib di jalur utama. | Tim Produk & Teknis |
| **Arsitektur B2B Multi-Store Ringan (`store_id` + Auto-Seed Template)** | Meningkatkan skalabilitas produk agar bisa dipakai banyak toko bunga dengan *effort* backend minimal, sambil tetap menyediakan *1-Click Demo Login* yang instan untuk pengujian mandiri. | Aplikasi *single-tenant hardcoded* (1 toko saja); atau Full Enterprise Multi-Tenant (RBAC + billing). | Tim Produk |
| **Pengiriman Nota/Bukti Pengambilan PDF via Email API (Resend) sebagai aksi eksternal utama** | Memberikan fungsi nyata sebagai nota bukti pengambilan buket sekaligus membuktikan *external tool calling* yang stabil, gratis, dan mudah diverifikasi secara langsung saat pengujian maupun demonstrasi. | Bergantung penuh pada WhatsApp Gateway tidak resmi (rawan *logout/ban*) sebagai satu-satunya aksi keluar. | Tim Produk & Teknis |
| **Pemecahan Multi-Model (*Multi-Model Routing*) di kode backend (Triage → Orchestrator → Composer)** | Menjaga beban tiap panggilan AI tetap ringan, mempercepat latensi respons saat demonstrasi, menghemat token, mengurangi halusinasi, serta memudahkan *debugging* per modul. | Menggunakan satu *monolithic prompt* pada satu model besar untuk menangani klasifikasi, penalaran, dan penulisan balasan sekaligus. | Tim Produk & Teknis |
| **Matematika stok, waste buffer 15%, & HPP dilakukan deterministik di backend** | Menghilangkan risiko kesalahan hitung (*hallucination*) dari LLM yang fatal pada pembukuan dan penetapan margin usaha. | Membiarkan LLM menghitung total harga, stok pecahan, dan laba langsung di dalam prompt teks. | Tim Teknis |

---

## 6. Dampak ke Tim Teknis & Pembagian Beban (3 Web Developers)

Untuk menjaga *code ownership* yang merata dan menghindari kemacetan pengerjaan dalam ~18 hari efektif:

| Peran | Tanggung Jawab Utama (Must-Have) | Tanggung Jawab Tambahan (Should-Have) |
|---|---|---|
| **Developer 1 — Frontend & HITL UX** | Halaman Login (*1-Click Demo* + *Register Store*), `/order/[storeSlug]` (form pesan publik per toko), `/inbox` (Paste + 3 Preset Simulator + **Live Agent Reasoning Log**), `/approvals` (**Decision Card**, Non-Catalog Lock, Edit & Approve), `/inventory` (stok + Draf Restock), `/ledger` (pembukuan + slot). | UI ubah kapasitas tanggal khusus & filter status bayar. |
| **Developer 2 — Backend Core, DB & Deployment** | Skema Prisma multi-store (`stores` + 8 tabel inti), *seed* data sintetis & template toko baru, seluruh *deterministic tools* (aturan katalog, stok pecahan + 15% waste, HPP 30%/70%, kapasitas slot, transaksi atomik *commit & restock*), deployment produksi (Vercel + PostgreSQL). | Endpoint ekspor CSV & manajemen slot tanggal khusus. |
| **Developer 3 — AI Agent Engine, PDF & Integrasi Eksternal** | Implementasi 3 modul *Multi-Model Routing* (*Triage*, *Adaptive Tool-Calling Orchestrator* + *fallback*, *Reply & Restock Composer*) via OpenRouter, pencatatan `agent_runs`, *composer* `CUSTOM_BUDGET` & pencarian substitusi stok, generator **Nota/Bukti Pengambilan PDF**, integrasi **Resend Email API / SMTP**, serta standar endpoint webhook masuk/keluar. | Template workflow opsional `n8n` (`/workflows/*.json`) untuk konektor WA Bisnis. |

**Pertimbangan QA & Operasional:**
- Seluruh *preset* simulator harus memiliki tombol **"Reset Data Demo"** (atau menggunakan *seed* aman) agar sesi *smoke test* berulang oleh penguji tidak membuat stok demo habis permanen.
- Error pada LLM API atau Email API wajib ditangani dengan *graceful fallback* (pesan error jelas + opsi retry / salin manual) agar tidak menimbulkan *blank screen* saat demonstrasi langsung.

---

## 7. Asumsi, Risiko, & Pertanyaan Terbuka

- **`[ASUMSI]` Email pembeli sebagai alternatif nota pengambilan:** Diasumsikan pembeli bersedia memberikan alamat email (atau penjual menginputkannya di form/chat) untuk menerima Nota PDF resmi pengambilan bunga; jika tidak ada email, penjual tetap bisa mengunduh Nota PDF dan menyalin draf balasan DM/WA.
- **`[ASUMSI]` Stabilitas Resend Free Tier:** Resend menyediakan kuota gratis yang memadai untuk demo; namun pengiriman ke sembarang alamat email eksternal pada Resend membutuhkan domain terverifikasi (tanpa custom domain, mode sandbox Resend hanya mengirim ke email pemilik akun).
- **`[RISIKO]` Domain Verifikasi Email (Resend) saat *Smoke Test*:** Jika tim belum memiliki domain kustom murah untuk verifikasi Resend, pengiriman ke email acak bisa gagal. *Mitigasi:* Verifikasi domain kustom sederhana atau gunakan SMTP/Gmail App Password (`nodemailer`) sebagai *fallback* pengiriman email nyata tanpa batasan penerima.
- **`[RISIKO]` Kuota & Rate Limit API LLM:** Penggunaan OpenRouter/Gemini saat pengujian berulang berisiko terkena batas permintaan. *Mitigasi:* Konfigurasi *fallback model* otomatis di OpenRouter dan *caching/guard* agar tidak terjadi pemanggilan ganda (*double submit*).
- **`[PERTANYAAN]`** Apakah tim sudah memiliki domain kustom untuk verifikasi Resend Email API, atau lebih praktis menggunakan `nodemailer` (SMTP) / Resend dengan domain murah?

---

## 8. Out of Scope

- Integrasi langsung *Instagram Messaging API* (Meta Developer) pada versi MVP.
- Kewajiban *hosting* server `n8n` agar fitur inti aplikasi dapat berjalan (`n8n` murni bersifat konektor eksternal opsional).
- Fitur manajemen multi-karyawan/peran (*RBAC*), modul langganan/billing SaaS, *payment gateway* otomatis, dan aplikasi *native mobile/desktop*.
- Penggunaan data pribadi pelanggan asli pada akun demo, tangkapan layar, maupun repositori (wajib 100% data sintetis/fiktif).

---

## 9. Changelog

| Versi | Tanggal | Perubahan | Alasan |
|---|---|---|---|
| 1.0 | 11 Des 2026 | Draf awal ruang lingkup MVP, *appetite*, MoSCoW, matriks evaluasi kualitatif, dan *3-Stage Multi-Model Routing*. | Baseline perencanaan awal MVP. |
| 1.1 | 21 Des 2026 | Menambahkan *Public Store Order Link* (`/order/[storeSlug]`) ke cakupan *Must-Have*, memperbarui sisa waktu menjadi 16 hari (~11–12 hari efektif), dan mengesahkan dokumen (`Approved`). | Mengurangi friksi input manual DM, menangkap email pembeli untuk Nota PDF, dan menyesuaikan jadwal aktual menuju batas *code freeze* 6 Januari 2027. |
| 1.2 | 21 Des 2026 | Pembaruan nama merek produk menjadi **Arumpuspa**. | Finalisasi identitas merek. |
