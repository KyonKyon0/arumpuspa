<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/brand/arumpuspa-mark-color.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./public/brand/arumpuspa-mark-light.svg" />
  <img src="./public/brand/arumpuspa-mark-light.svg" alt="Logo Arumpuspa" width="112" height="112" />
</picture>

# Arumpuspa

*Harumnya Bunga, Hangatnya Cerita.*

Aplikasi web B2B multi-store berbasis Agentic AI dengan kendali Human-in-the-Loop untuk pelaku usaha mikro buket bunga dan *custom gift* di Instagram dan WhatsApp.

![Tech League 2026](https://img.shields.io/badge/Tech_League_2026-Software_Development-4A5A35?style=flat-square)
![Multi-Store](https://img.shields.io/badge/Architecture-Multi--Store_B2B-8E5252?style=flat-square)
![HITL](https://img.shields.io/badge/AI_Pattern-Human--in--the--Loop-7D5A1F?style=flat-square)

</div>

---

## Ringkasan Proyek

Pelaku usaha mikro buket bunga buatan (*crochet*, *pipewire*, *artificial*) dan *custom gift* biasanya menerima pesanan lewat pesan bebas di DM Instagram atau WhatsApp. Satu pesan sering mencampur jenis rangkaian, warna *wrapping*, bunga di luar katalog, batas *budget*, teks kartu ucapan, dan jadwal pengambilan.

Jika seluruh proses itu dihitung manual, penjual rawan salah menakar harga, kehabisan stok bahan kemasan, bentrok jadwal produksi, serta tidak memiliki arsip nota dan pembukuan yang rapi.

**Arumpuspa** mengubah pesan pesanan tidak terstruktur menjadi rancangan keputusan yang siap ditinjau penjual sebelum dieksekusi:

1. **Pesanan masuk lintas kanal:** pembeli mengisi tautan pemesanan toko (`/order/:storeSlug`), atau penjual memakai *paste* chat DM/WA, simulator, dan webhook.
2. **Orkestrasi AI 3 tahap + aturan deterministik:** agen AI memisahkan sapaan/FAQ dari pesanan nyata (*triage*), memanggil tool pengecekan katalog, stok pecahan (dengan *waste buffer* 15%), substitusi bahan, dan kapasitas harian (*orchestrator*), lalu menyusun draf balasan Bahasa Indonesia (*composer*). Seluruh harga, HPP (pemisahan 30% bahan kemasan dan 70% jasa + *overhead* Rp2.500/pesanan), margin, dan slot dihitung oleh kode backend, bukan tebakan LLM.
3. **Gerbang persetujuan penjual (Human-in-the-Loop):** tidak ada stok yang dipotong, slot yang dikunci, pembukuan yang dicatat, atau nota yang dikirim sebelum penjual menekan persetujuan. Item di luar katalog (*non-catalog*) dikunci otomatis sampai penjual mengisi harga jual, estimasi modal, dan waktu pengerjaan.
4. **Eksekusi atomik & restock proaktif:** setelah disetujui, backend menjalankan transaksi database atomik untuk memotong stok, mengunci slot, mencatat omzet/HPP ke pembukuan, membuat Nota PDF, mengunggah ke CDN, mengirim email pembeli, serta menyiapkan draf restock bila ada bahan yang mencapai batas minimum.

Proyek ini dikembangkan untuk kompetisi **Tech League 2026** (GDGoC IPB University, cabang Software Development) dengan arah visual **Soft Garden** berbasis sistem warna terverifikasi kontras WCAG.

---

## Tech Stack

<div align="center">

### Frontend & UI
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Chakra UI](https://img.shields.io/badge/Chakra_UI_v3-319795?style=for-the-badge&logo=chakraui&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-1E241B?style=for-the-badge&logo=framer&logoColor=white)
![Lucide](https://img.shields.io/badge/Lucide_Icons-F56565?style=for-the-badge&logo=lucide&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router_7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query_5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)

### Backend, Database & Deployment
![Hono](https://img.shields.io/badge/Hono_4-E36002?style=for-the-badge&logo=hono&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Turso](https://img.shields.io/badge/Turso_libSQL-4FF8D2?style=for-the-badge&logo=turso&logoColor=1E241B)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=1E241B)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

### AI Agent, Dokumen & Komunikasi
![Groq](https://img.shields.io/badge/Groq_API-F55036?style=for-the-badge)
![ImageKit](https://img.shields.io/badge/ImageKit.io-0061FF?style=for-the-badge)
![PDFKit](https://img.shields.io/badge/PDFKit-4A5A35?style=for-the-badge)
![Resend](https://img.shields.io/badge/Resend-1E241B?style=for-the-badge&logo=resend&logoColor=white)

</div>

| Lapisan | Teknologi | Peran di Arumpuspa |
| --- | --- | --- |
| Frontend | React 19, Vite 6, TypeScript 5 | SPA responsif untuk halaman pemesanan pembeli dan dashboard penjual |
| Routing & State | React Router 7, TanStack Query 5 | Navigasi rute publik/admin, caching, dan sinkronisasi data API |
| UI & Animasi | Chakra UI v3, Emotion, Motion, Lucide React | Sistem komponen Soft Garden (tanpa Tailwind CSS), animasi GPU-only, dan ikon SVG |
| Backend API | Hono 4, `@hono/vercel`, Zod | Serverless API *same-origin* di `/api/*` dengan validasi kontrak bersama (`shared/`) |
| Database | Turso (libSQL), Drizzle ORM | Penyimpanan multi-tenant terisolasi per `store_id` dengan transaksi atomik |
| AI Orchestration | Groq SDK (3-stage multi-model routing) | Triage (`llama-3.1-8b-instant`), reasoning & tool calling (`llama-3.3-70b-versatile`), fallback (`openai/gpt-oss-120b`), dan composer balasan |
| Media & Nota | PDFKit, ImageKit.io | Pembuatan Nota PDF di server dan penyimpanan/distribusi file lewat CDN |
| Email | Resend | Pengiriman Nota PDF beserta tautan unduhan ke pembeli dengan penanganan error terisolasi |
| Deployment | Vercel | Single deployment terpadu untuk frontend statis dan backend serverless |

---

## Dokumentasi Terkait

- [PRD (`docs/04-prd.md`)](./docs/04-prd.md)
- [Design System (`docs/05-design.md`)](./docs/05-design.md)
- [Technical Spec (`docs/06-spec.md`)](./docs/06-spec.md)
- [Changelog (`docs/CHANGELOG.md`)](./docs/CHANGELOG.md)
