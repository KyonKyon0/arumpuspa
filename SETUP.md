# Setup & Deployment Guide — Arumpuspa

Panduan ini menyiapkan repositori tunggal **Vite + Hono (Vercel) + Turso/Drizzle + Chakra UI v3 + Motion + Groq + ImageKit.io + Resend**.

> **Prasyarat:** Node.js **>= 20 LTS**, `npm` (atau `pnpm`), akun **Turso**, **Groq**, **ImageKit.io**, **Resend**, dan **Vercel**.

---

## 1. Inisialisasi Proyek

```bash
# Buat proyek Vite React + TypeScript
npm create vite@latest arumpuspa -- --template react-ts
cd arumpuspa
```

Salin file dari paket `handoff/` ke root proyek:
- `handoff/AGENTS.md` → `./AGENTS.md`
- `handoff/schema.sql` → `./server/db/schema.sql`
- `handoff/theme.ts` → `./src/theme.ts`

*(Opsional)* Salin juga `03-scope.md`, `04-prd.md`, `05-design.md`, `06-spec.md` ke folder `./docs/` pada repo agar *coding agent* selalu punya rujukan lengkap.

---

## 2. Instalasi Dependensi

```bash
# Frontend (UI, Animasi, Ikon, Routing, State)
npm install @chakra-ui/react @emotion/react motion lucide-react react-router-dom @tanstack/react-query

# Backend (Hono + Vercel Adapter + Validasi)
npm install hono @hono/vercel @hono/zod-validator zod bcryptjs

# Database (Turso libSQL + Drizzle ORM)
npm install @libsql/client drizzle-orm

# Integrasi Eksternal (Groq LLM, ImageKit CDN, Resend Email, PDF)
npm install groq-sdk @imagekit/nodejs resend pdfkit

# Dev Dependencies
npm install -D @hono/node-server tsx drizzle-kit @types/bcryptjs @types/pdfkit @types/node
```

> **Catatan:** Jangan memasang Tailwind CSS karena seluruh komponen dan *styling* menggunakan **Chakra UI v3**.

---

## 3. Konfigurasi Font & Provider (`index.html` & `src/main.tsx`)

Tambahkan Google Fonts pada `index.html`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Lora:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
  rel="stylesheet"
/>
```

Bungkus aplikasi pada `src/main.tsx`:
```tsx
import { ChakraProvider } from "@chakra-ui/react"
import { MotionConfig } from "motion/react"
import { system } from "./theme"

// Inside render:
<ChakraProvider value={system}>
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
</ChakraProvider>
```

---

## 4. Konfigurasi Vite Dev Proxy & Vercel Rewrites

### `vite.config.ts`
```ts
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8787",
    },
  },
})
```

### `vercel.json`
```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

### `api/index.ts` (Vercel Function Entry)
```ts
import { handle } from "@hono/vercel"
import { app } from "../server/app"

export default handle(app)
```

---

## 5. Environment Variables (`.env.example`)

Buat `.env` lokal (jangan pernah *commit* ke Git) dan daftarkan seluruh variabel yang sama di **Vercel Project Settings → Environment Variables**:

```env
# App & Auth
JWT_SECRET=ganti-dengan-random-string-minimal-32-karakter
WEBHOOK_SECRET=ganti-dengan-secret-webhook-opsional
APP_BASE_URL=http://localhost:5173

# Turso Database (libSQL)
TURSO_DATABASE_URL=libsql://nama-db-anda.turso.io
TURSO_AUTH_TOKEN=isi-token-turso

# Groq Multi-Model API
GROQ_API_KEY=gsk_...
GROQ_MODEL_TRIAGE=llama-3.1-8b-instant
GROQ_MODEL_ORCHESTRATOR=llama-3.3-70b-versatile
GROQ_MODEL_FALLBACK=openai/gpt-oss-120b
GROQ_MODEL_COMPOSER=llama-3.1-8b-instant

# ImageKit.io CDN (Foto Katalog & Nota PDF)
IMAGEKIT_PRIVATE_KEY=private_...
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/id-anda

# Resend Email API (Nota / Bukti Pengambilan PDF)
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL="Arumpuspa <nota@domain-terverifikasi-anda.com>"
```

> **Penting soal Resend:** Pada *free tier*, pengirim default `onboarding@resend.dev` hanya dapat mengirim email ke alamat email pemilik akun Resend. **Verifikasi domain kustom** di dashboard Resend sebelum pengujian publik agar Nota PDF terkirim ke alamat email pembeli/penguji mana pun.

---

## 6. Setup Database Turso & Seed Data Sintetis

```bash
# Buat database di Turso CLI (atau lewat dashboard web Turso)
turso db create arumpuspa
turso db show arumpuspa --url
turso db tokens create arumpuspa

# Jalankan skema DDL awal
turso db shell arumpuspa < server/db/schema.sql

# Setelah server/db/seed.ts selesai ditulis, jalankan seed toko demo sintetis:
npx tsx server/db/seed.ts
```

*(Opsional)* Gunakan `npx drizzle-kit push` jika skema dikelola penuh lewat `server/db/schema.ts`.

---

## 7. Menjalankan Lokal (Dev) & Deploy ke Vercel

Tambahkan script di `package.json`:
```json
{
  "scripts": {
    "dev:web": "vite",
    "dev:api": "tsx watch server/dev.ts",
    "build": "tsc --noEmit && vite build",
    "typecheck": "tsc --noEmit"
  }
}
```

Deploy ke Vercel:
```bash
npm i -g vercel
vercel
vercel --prod
```

---

## 8. Checklist Pra-Submit (Batas Code Freeze: 6 Januari 2027)
- [ ] Seluruh variabel `.env` terpasang di Vercel produksi dan URL live aktif minimal hingga **19 Januari 2027 (23.59 WIB)**.
- [ ] Tombol **1-Click Demo Login**, **3 Preset Simulator**, dan **Reset Data Demo** lulus uji di URL produksi.
- [ ] Domain **Resend** terverifikasi & pengiriman Nota PDF diuji ke email eksternal nyata.
- [ ] Seluruh `TS-01`–`TS-12` pada `06-spec.md` lulus pada desktop dan mobile (`375px`).
- [ ] Repositori GitHub berstatus **publik** dengan `README.md` 9 bagian wajib, **100% data sintetis**, serta deklarasi alat bantu AI & lisensi dependensi utama.
