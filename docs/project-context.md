# Project Context: Arumpuspa

> Dokumen konteks proyek untuk menyelaraskan ruang lingkup, keputusan arsitektur, dan target pengerjaan tim.

## 1. Ringkasan
- **Nama produk:** Arumpuspa *(sebelumnya nama kerja: Bloom Copilot; folder dokumen dipertahankan `docs/bloom-copilot/`)*
- **Satu kalimat:** Aplikasi web *Agentic Operations Copilot* berbasis *Human-in-the-Loop* bagi pelaku usaha mikro buket bunga dan *custom gift* berbasis media sosial (Instagram/WhatsApp) untuk memproses pesanan chat tidak terstruktur, memeriksa stok bahan baku dan kapasitas produksi, menghitung HPP/margin secara deterministik, hingga mencatat pembukuan dan menerbitkan nota otomatis.
- **Status tahap:** Selesai (Vibe Rules & Paket Handoff siap disalin ke repo eksekusi)
- **Mode alur:** Fast-track
- **Jenis project:** Kompetisi Nasional — Tech League 2026 (GDGoC IPB University, Cabang Software Development)
- **Deadline:**
  - **6 Januari 2027 (23.59 WIB):** Deadline Submission Preliminary & *Code Freeze* (sisa **16 hari** sejak 21 Des 2026)
  - **11 Januari 2027:** Pengumuman 5 Finalis
  - **16 Januari 2027 (23.59 WIB):** Deadline Pitch Deck
  - **17 Januari 2027:** Presentasi Final & *Live Demo* (Zoom: 10 menit presentasi/demo + 10 menit Q&A)
  - **19 Januari 2027 (23.59 WIB):** Batas minimal masa aktif *live deployment*, repo publik, dan tautan QR Poster
  - **30 Januari 2027:** Awarding Offline (wajib minimal 1 perwakilan tim hadir)

## 1b. Konteks Kompetisi & Rubrik Penilaian
- **Tema resmi:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*
- **4 Kriteria Teknis Wajib AI Agent:**
  1. *Beyond Text Generation* (bukan chatbot tanya-jawab atau *prompt wrapper*).
  2. *Tool Calling / Action Execution* (query/write DB, komputasi deterministik, generate PDF, trigger API/webhook).
  3. *Reasoning & Task Decomposition* (memecah instruksi tingkat tinggi menjadi sub-tugas berurutan/adaptif).
  4. *Human-in-the-Loop (HITL)* (gerbang persetujuan eksplisit sebelum eksekusi aksi kritis/permanen).
- **Rubrik Preliminary (100%):**
  - Implementasi Agen AI & Kolaborasi Manusia (25%)
  - Fungsionalitas & Kualitas Teknis Produk + Repo Publik (20%)
  - Identifikasi Masalah di Sektor Ekonomi Digital & 1 Target Pelanggan Utama (20%)
  - Arsitektur Sistem & Rekayasa Teknis (15%)
  - Rancangan UI/UX & Visual Poster + QR Preview (10%)
  - Potensi Dampak & Keberlanjutan (10%)
- **Rubrik Final (100%):**
  - Demonstrasi Live & Eksekusi Agen AI (30%)
  - Penguasaan Teknis & Tanya Jawab / *Code Ownership* (25%)
  - Fungsionalitas & Stabilitas Aplikasi (20%)
  - Kualitas Presentasi & Pitch Deck (15%)
  - UI/UX & Kesiapan Pengguna (10%)
- **Ukuran tim:** 3 Web Developers (FE & HITL UX, Backend Core/DB & Deployment, AI Agent Orchestration/Tools & PDF/Webhook).
- **Output wajib Preliminary (6 Januari 2027):**
  1. Aplikasi Web *Live Deployment* (dapat diakses tanpa login atau dengan *1-Click Demo Login*).
  2. Repositori GitHub/GitLab Publik (dengan `README.md` 9 bagian wajib).
  3. Proposal Teknis PDF (maks. 10 halaman isi, 1 hal Daftar Pustaka IEEE, 5 hal Lampiran berisi 3–6 screenshot).
  4. Video Demonstrasi (90 detik – 3 menit, min. 720p, *one-take* tanpa potongan).
  5. Poster Karya (4:5, 1080×1350 px, QR Code preview tanpa login).
  6. Surat Pernyataan Orisinalitas (deklarasi penggunaan alat bantu AI wajib dicantumkan).

## 2. Masalah dan target pengguna
- **Problem statement (versi terkini):** Pelaku usaha mikro buket bunga dan *custom gift* berbasis media sosial kesulitan mengubah pesan pesanan *custom* yang tidak terstruktur (via DM IG/WA) menjadi keputusan harga, pengecekan stok bahan terbatas, dan jadwal pengerjaan yang akurat secara cepat — akibatnya mereka cenderung menyederhanakan harga secara manual, berisiko kehabisan stok/margin tipis, dan tidak memiliki pencatatan nota serta pembukuan yang rapi.
- **Pengguna utama (ICP tunggal):** Pelaku usaha mikro buket bunga buatan (*crochet/pipewire/artificial*) dan *custom gift* skala *one-man show* / mahasiswa yang berjualan melalui Instagram dan WhatsApp.
- **Stakeholder:** Pelaku UMKM penjual buket (pengguna utama), pembeli *custom gift* (penerima balasan & nota), dewan juri Tech League 2026 (evaluator teknis & bisnis).
- **Orang tech yang terdampak:** Tim 3 Web Developers yang harus membangun, men-deploy, menjaga kestabilan sistem hingga 19 Januari 2027, dan menguasai seluruh basis kode untuk sesi Q&A Final.

## 3. Konteks bisnis
- **Tujuan dan metrik sukses:**
  - *Produk:* Memangkas waktu pemrosesan 1 pesanan *custom* (dari chat masuk → cek stok/HPP/slot → nota & pembukuan) menjadi di bawah 60 detik dengan akurasi hitung HPP 100% deterministik dan 0 aksi permanen tanpa persetujuan penjual.
  - *Kompetisi:* Lolos Top 5 Finalis (Preliminary) dan menampilkan *live demo* 100% stabil di Final.
- **Batasan:** Tenggat *code freeze* ketat 6 Januari 2027 (~16 hari tersisa sejak 21 Des 2026); wajib data sintetis/fiktif 100% (tidak boleh data pribadi asli); wajib deklarasi alat AI; tidak boleh bergantung pada layanan *free trial* yang kedaluwarsa sebelum 19 Januari 2027.
- **Alternatif yang ada hari ini:** Hitung manual pakai kalkulator/Notes HP/Excel, menyamakan harga paket dan satuan demi kemudahan hitung, POS kasir ritel umum (tidak mendukung resep BOM *custom* per tangkai/bundle dan *waste buffer*), serta chatbot umum seperti ChatGPT (tidak terhubung ke DB stok/slot dan rawan salah hitung matematika).

## 4. Konteks teknis
- **Stack:** Dikunci — **Frontend:** Vite + React + TypeScript + **Chakra UI v3** + **Motion (`motion/react`)** + Lucide React (tanpa Tailwind CSS); **Backend:** Hono + TypeScript + `@hono/vercel` + Zod (satu proyek/deployment Vercel *same-origin*); **Database:** Turso (libSQL) + Drizzle ORM; **CDN/File:** ImageKit.io (`@imagekit/nodejs`); **LLM:** Groq API (`groq-sdk`, 3-stage multi-model routing + fallback); **Email Nota PDF:** **Resend** (`resend`).
- **Coding agent:** Antigravity
- **Folder project (repo):** Belum ditentukan (*single repo* terpadu Vite + Hono di luar workspace dokumentasi)
- **Integrasi eksternal:** Groq API (LLM multi-model), ImageKit.io (CDN foto katalog & Nota PDF), Resend (email Nota PDF), serta Webhook masuk/keluar standar (opsional konektor `n8n` + WA Bisnis).
- **Catatan khusus:**
  - Seluruh matematika HPP, stok bahan (*decimal* lembar + 15% *waste buffer*), dan validasi kapasitas **wajib deterministik di kode backend**, bukan tebakan teks LLM.
  - Sediakan **1-Click Demo Login** dan **DM/WA Chat Simulator** berisi 3 skenario preset agar juri dapat melakukan *smoke test* mandiri tanpa ketergantungan server pihak ketiga.

## 5. Status dan keputusan
| Tanggal | Keputusan | Alasan | Opsi yang ditolak |
|---|---|---|---|
| 2026-12-10 | Fokus pada sektor Ekonomi Digital dengan 1 ICP: UMKM buket bunga & *custom gift* via medsos | Memenuhi bobot 20% tema ekonomi digital, HITL natural menyangkut uang/stok/slot, serta ada akses langsung ke bisnis nyata | Questify (off-theme & prompt wrapper); Virtual Startup Team palugada (terlalu luas, rawan dangkal) |
| 2026-12-10 | Platform produk: Responsive Web App | Paling aman untuk *smoke test* juri via URL, QR Poster tanpa install, *live demo* Zoom, dan sesuai tim 3 Web Dev | Native Mobile App (Android/iOS) dan Desktop App |
| 2026-12-11 | Intake channel *channel-agnostic* (DM IG / WA Chat Simulator + Webhook), tanpa integrasi langsung Meta Instagram DM API di MVP | Riset P1 menunjukkan order terjadi di DM IG; Meta App Review terlalu berisiko untuk tenggat 26 hari & menghambat *smoke test* juri | Direct Instagram Messaging API (Meta Developer) pada fase MVP |
| 2026-12-11 | Orkestrasi AI utama: Pure Code Backend dengan *3-Stage Multi-Model Routing* (Triage → Reasoning/Tool Calling → Reply Composer) via 1 API key OpenRouter, dengan `n8n` sebagai konektor webhook WA opsional (*Should-Have*) | Menjaga beban AI ringan & cepat, menghilangkan *single point of failure* hosting Docker n8n, memperkuat *code ownership* (25% Final), sambil tetap membuka opsi integrasi WA Bisnis | Self-hosted `n8n` sebagai *orchestrator* wajib; *single monolithic prompt* pada satu model |
| 2026-12-11 | Arsitektur B2B Multi-Store Ringan (`stores` + `store_id` + *auto-seed* template + 1-Click Demo Login) | Meningkatkan skalabilitas B2B agar bisa dipakai banyak toko bunga tanpa beban RBAC/billing, sekaligus menjaga *smoke test* juri tetap instan | Aplikasi *single-tenant* 1 toko saja; Full Enterprise RBAC + billing |
| 2026-12-11 | Aksi eksternal nyata: Generate Nota PDF & kirim otomatis via Email API (Resend / SMTP) sebagai bukti pengambilan bunga | Stabil, gratis, mudah diverifikasi saat *smoke test* & *live demo*, dan punya nilai guna nyata bagi pembeli | Bergantung pada WA Gateway tidak resmi sebagai satu-satunya aksi eksternal |
| 2026-12-11 | Menjalankan alur *Fast-track* (lewati `02-opportunity.md`) | Domain katalog bisnis nyata dan alur masalah sudah cukup terdefinisi sehingga fokus langsung ke validasi ringkas, pemotongan scope, dan PRD | Alur penuh dengan pemetaan peluang panjang yang menyita waktu dari 26 hari tersisa |
| 2026-12-21 | Menambahkan *Public Store Order Link* (`/order/[storeSlug]`) ke MVP & menyetujui Scope v1.1 (Gate 1) | Mengurangi friksi *copy-paste* DM manual, menangkap email pembeli untuk Nota PDF, serta memperkuat nilai B2B Multi-Store | Mewajibkan penjual menyalin setiap chat DM secara manual |
| 2026-12-21 | Menyetujui PRD v1.0 (Gate 2) & mengunci arah visual **Soft Garden** (`#D8A2A2`, `#FFDCDC`, `#FFF9D6`, `#8EA66B`), **Chakra UI v3**, dan **Motion (`motion/react`)** | Estetika botani hangat & lapang sesuai domain toko bunga, komponen aksesibel siap pakai mempercepat sprint 16 hari, serta sistem *styling* tunggal tanpa konflik CSS | Menggabungkan Tailwind CSS dengan Chakra UI v3; membangun komponen UI custom dari nol; memakai teks putih di atas pastel sage/rose (gagal WCAG) |
| 2026-12-21 | Mengunci nama merek final: **Arumpuspa** (*arum* = harum, *puspa* = bunga) | Elegan, berbahasa Indonesia, mudah diingat, selaras dengan arah visual *Soft Garden* dan positioning B2B florist | Nama kerja Bloom Copilot; istilah Inggris generik |
| 2026-12-21 | Mengunci tech stack final: **Vite + Chakra UI v3 + Motion (FE), Hono (BE), Turso + Drizzle ORM (DB), ImageKit.io (CDN), Groq API (LLM multi-model)** | Ringan, cepat di-develop paralel dalam monorepo, inferensi Groq sangat cepat untuk *live demo*, dan hosting PDF/gambar terkelola via ImageKit.io | Next.js monolith + Tailwind + PostgreSQL/Prisma + OpenRouter |
| 2026-12-21 | Menyatukan FE + BE dalam **1 proyek Vercel** (`@hono/vercel`, *same-origin*) & mengunci **Resend** untuk email Nota PDF | Menghilangkan kompleksitas server backend terpisah/CORS, minim risiko *cold-sleep*, serta integrasi lampiran PDF Resend sederhana | Backend Hono terpisah (Render/Railway); `nodemailer` SMTP |

## 6. Pertanyaan terbuka dan asumsi
- [RISIKO] Verifikasi domain **Resend** wajib selesai sebelum 6 Januari 2027 agar Nota PDF bisa dikirim ke alamat email pembeli/penguji mana pun (tanpa domain terverifikasi, Resend sandbox hanya mengirim ke email pemilik akun).
- [ASUMSI] Penjual buket bersedia menginput data katalog & stok awal jika proses *onboarding* awal dibuat ringkas (atau dibantu template bawaan).
- [ASUMSI] Bentrok kapasitas produksi harian dan ketiadaan nota/pembukuan resmi merupakan *pain* bernilai tinggi di luar masalah hitung harga & stok terbatas (belum tervalidasi langsung dari P1).
- [ASUMSI] Waktu pengembangan efektif tersisa ~11–12 hari kerja (22 Des – 1 Jan) agar 5 hari terakhir (2–6 Jan) aman untuk QA, video *one-take*, proposal, dan poster.

## 7. Dokumen
| File | Status | Versi |
|---|---|---|
| 01-discovery.md | Approved | 1.1 |
| 02-opportunity.md | Dilewati (Fast-track) | - |
| 03-scope.md | Approved | 1.2 |
| 04-prd.md | Approved | 1.1 |
| 05-design.md | Approved | 1.1 |
| 06-spec.md | Approved | 1.1 |
| 07-vibe-rules.md | Approved | 1.0 |
