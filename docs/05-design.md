# Design System & UI/UX Specification — Arumpuspa

**Versi:** 1.2 | **Tanggal:** 2026-12-22 | **Status:** Approved | **Penulis:** Tim Produk (pembaruan v1.2: Hakim) | **Referensi:** [project-context.md](./project-context.md), [03-scope.md](./03-scope.md), [04-prd.md](./04-prd.md)

---

## TL;DR

Dokumen ini mendefinisikan sistem desain **Soft Garden** untuk **Arumpuspa** yang memadukan estetika botani yang tenang, bersih, dan hangat (permukaan putih lapang, kartu membulat lembut, **aksen *glassmorphism* terkendali** untuk *navbar*, tombol sekunder/melayang, dan *overlay*, tombol *pill* kontras tinggi, serta *progress ring* ringkas) dengan kejelasan operasional *dashboard* B2B. Palet warna inti menggunakan empat warna botani pilihan (**Dusty Rose `#D8A2A2`**, **Soft Petal Blush `#FFDCDC`**, **Warm Buttercream `#FFF9D6`**, dan **Sage Leaf `#8EA66B`**) yang dilengkapi token *ink* gelap terverifikasi agar memenuhi standar kontras **WCAG AA (≥ 4.5:1)**. Seluruh antarmuka dibangun di atas komponen siap pakai **Chakra UI v3** (`createSystem` + `semanticTokens`) dengan animasi fungsional ringan dari **Motion (`motion/react`)**, menggantikan Tailwind CSS agar sistem *styling* tetap tunggal dan ringan.

---

## 1. Arah Visual & Prinsip Soft Garden

Gaya visual **Soft Garden** diadopsi agar alat kerja penjual buket bunga terasa akrab dengan karakter produk mereka—bukan seperti *software* akuntansi kaku—namun tetap tegas dalam menyorot keputusan kritis (*Human-in-the-Loop*), peringatan margin, dan angka keuangan.

### 1.1 Karakteristik Utama
- **Lapang & Bersih (*Airy Light Canvas*):** Latar utama *warm off-white* (`#FAF9F5`) dengan kartu putih bersih (`#FFFFFF`) bersudut membulat besar (`16px–24px`) dan bayangan sangat halus.
- **Kontras Tegas untuk Aksi Utama:** Tombol aksi utama (*Primary CTA* seperti **Setujui & Kunci Order**, **1-Click Demo Login**, dan **Proses Pesanan**) menggunakan tombol *pill* warna **Botanical Ink (`#1E241B`)** dengan teks putih—dipasangkan dengan aksen **Sage Leaf (`#8EA66B`)** untuk menandai status aman/selesai, **Warm Buttercream (`#FFF9D6`)** untuk peringatan ringan, dan **Soft Petal Blush / Dusty Rose (`#FFDCDC` / `#D8A2A2`)** untuk perhatian kritis atau *Non-Catalog Lock*.
- **Visual Operasional yang *Glanceable*:** Mengadopsi *mini circular progress indicators* untuk metrik cepat (Margin %, Kuota Slot Harian, Stok Kritis) dan *segmented pill tabs* untuk berpindah antar mode atau filter.
- **Fokus pada Keterbacaan Angka:** Seluruh nominal Rupiah, persentase margin, durasi (ms), dan stok pecahan (`0,5 lembar`, `1,2 m`) memakai `font-variant-numeric: tabular-nums` agar rapi sejajar di tabel dan kartu keputusan.

---

## 2. Sistem Warna & Design Tokens (Terverifikasi WCAG)

### 2.1 Palet Merek Inti (*Core Soft Garden Palette*)

| Nama Warna | Token Chakra UI | Hex | RGB | Peran Utama |
|---|---|---|---|---|
| **Sage Leaf** | `garden.sage` | `#8EA66B` | `rgb(142, 166, 107)` | Aksen utama botani: *progress ring*, *highlight* status siap/aman, ikon aksen, dan latar lencana lembut. |
| **Dusty Rose** | `garden.rose` | `#D8A2A2` | `rgb(216, 162, 162)` | Aksen sekunder floral: garis tepi lembut status kritis, aksen dekoratif katalog, dan kartu sorotan lembut. |
| **Soft Petal Blush** | `garden.blush` | `#FFDCDC` | `rgb(255, 220, 220)` | Latar lembut peringatan kritis (*Non-Catalog Lock*, stok habis, aksi *Reject*, atau *margin* negatif). |
| **Warm Buttercream** | `garden.cream` | `#FFF9D6` | `rgb(255, 249, 214)` | Latar lembut peringatan perhatian (*LOW_STOCK_SCRAP_CHECK*, margin tipis, status `PENDING_APPROVAL`). |

### 2.2 Warna Pendukung Netral & Aksesibilitas (*WCAG-Safe Pairs*)

> **Aturan Aksesibilitas Wajib:** Teks putih (`#FFFFFF`) **TIDAK BOLEH** diletakkan langsung di atas `#8EA66B` (kontras `2.69:1` — gagal) maupun `#D8A2A2` (kontras `2.19:1` — gagal). Gunakan pasangan token *ink* gelap berikut agar seluruh teks selalu terbaca tajam.

| Token Semantik | Hex | Fungsi | Bukti Rasio Kontras |
|---|---|---|---|
| `bg.canvas` | `#FAF9F5` | Latar halaman utama (*warm airy paper*) | — |
| `bg.surface` | `#FFFFFF` | Permukaan kartu, modal, dan panel utama | — |
| `bg.subtle` | `#F3F5EE` | Latar *input*, area log ringan, dan *hover* baris | — |
| `border.subtle` | `#E6E8E0` | Garis tepi kartu, *divider*, dan tabel | — |
| `fg.default` | `#1E241B` | Teks utama, judul, angka, & **Primary Pill Button BG** | `15.87:1` di `#FFFFFF` · `15.06:1` di `#FAF9F5` |
| `fg.muted` | `#4E5649` | Label sekunder, teks bantu, dan metadata log | `7.63:1` di `#FFFFFF` · `7.25:1` di `#FAF9F5` · `6.94:1` di `#F3F5EE` · `6.70:1` di `#EDF2E4` (terverifikasi 2026-12-22) |
| `sage.deep` | `#4A5A35` | Teks/ikon status sukses & tombol aksen teks putih | `7.49:1` di `#FFFFFF` · `7.49:1` teks putih di atasnya |
| `rose.deep` | `#8E5252` | Teks/ikon status kritis, *Non-Catalog Lock*, & *Reject* | `6.04:1` di `#FFFFFF` · `4.75:1` di `#FFDCDC` |
| `ochre.deep` | `#7D5A1F` | Teks/ikon status perhatian (`PENDING_APPROVAL`, *scrap check*) | `5.89:1` di `#FFF9D6` |

### 2.3 Matriks Warna Status Semantik

| Status Sistem / UI | Latar (*Fill*) | Teks & Ikon (*Ink*) | Indikator Wajib (Non-Warna) |
|---|---|---|---|
| `CONFIRMED` / `DONE` / Margin Aman | `#8EA66B` (soft fill `rgba(142,166,107,0.22)`) | `#4A5A35` (atau `#1E241B` di atas solid `#8EA66B`) | Ikon centang + label teks status |
| `PENDING_APPROVAL` / `WARNING` / Margin Tipis / *Scrap Check* | `#FFF9D6` | `#7D5A1F` (border `#E7DC98`) | Ikon jam / segitiga peringatan + label teks |
| `LOCKED` (*Non-Catalog*) / `REJECTED` / Stok Habis / Gagal | `#FFDCDC` | `#8E5252` (border `#D8A2A2`) | Ikon gembok / silang + alasan eksplisit |
| `ANALYZING` / `RUNNING` | `#F3F5EE` | `#1E241B` | *Spinner* / *pulse* ringan + label tahap model |
| Aksi Utama (`Approve`, `Demo Login`, `Submit`) | `#1E241B` | `#FFFFFF` | *Focus ring* `#4A5A35` (`2px offset`) |

### 2.4 Contoh Definisi Token Chakra UI v3 (`theme.ts`)

```ts
import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react"

const config = defineConfig({
  theme: {
    tokens: {
      fonts: {
        display: { value: "var(--font-lora), Georgia, serif" },
        body: { value: "var(--font-plus-jakarta-sans), system-ui, sans-serif" },
        heading: { value: "var(--font-plus-jakarta-sans), system-ui, sans-serif" },
      },
      colors: {
        garden: {
          rose: { value: "#D8A2A2" },
          roseDeep: { value: "#8E5252" },
          blush: { value: "#FFDCDC" },
          cream: { value: "#FFF9D6" },
          ochreDeep: { value: "#7D5A1F" },
          sage: { value: "#8EA66B" },
          sageSoft: { value: "#EDF2E4" },
          sageDeep: { value: "#4A5A35" },
          ink: { value: "#1E241B" },
          inkMuted: { value: "#4E5649" },
          canvas: { value: "#FAF9F5" },
          surface: { value: "#FFFFFF" },
          subtle: { value: "#F3F5EE" },
          line: { value: "#E6E8E0" },
        },
      },
      radii: {
        card: { value: "20px" },
        panel: { value: "24px" },
        pill: { value: "9999px" },
      },
    },
    semanticTokens: {
      colors: {
        "bg.canvas": { value: "{colors.garden.canvas}" },
        "bg.surface": { value: "{colors.garden.surface}" },
        "bg.subtle": { value: "{colors.garden.subtle}" },
        "fg.default": { value: "{colors.garden.ink}" },
        "fg.muted": { value: "{colors.garden.inkMuted}" },
        "border.subtle": { value: "{colors.garden.line}" },
        "brand.solid": { value: "{colors.garden.ink}" },
        "brand.accent": { value: "{colors.garden.sage}" },
        "status.safe.bg": { value: "{colors.garden.sageSoft}" },
        "status.safe.fg": { value: "{colors.garden.sageDeep}" },
        "status.warn.bg": { value: "{colors.garden.cream}" },
        "status.warn.fg": { value: "{colors.garden.ochreDeep}" },
        "status.danger.bg": { value: "{colors.garden.blush}" },
        "status.danger.fg": { value: "{colors.garden.roseDeep}" },
      },
    },
  },
})

export const system = createSystem(defaultConfig, config)
```

> **Catatan Arsitektur Styling:** Aplikasi **hanya menggunakan Chakra UI v3** sebagai sistem *styling* dan komponen utama (tidak mencampur dengan Tailwind CSS) untuk mencegah konflik CSS *reset*, mengurangi ukuran *bundle*, dan menjaga konsistensi token di seluruh 3 pengembang. Aplikasi dikunci pada **Light Mode** pada MVP agar seluruh kombinasi palet *Soft Garden* konsisten dan teruji.

### 2.5 Lapisan Glassmorphism (*Soft Garden Frosted Glass*)

*Glassmorphism* diterapkan secara selektif sebagai **lapisan kedalaman sekunder** di atas foto/video hero atau konten yang digulir (*scroll*)—mengacu pada panduan *UI/UX Pro Max* (`style: glassmorphism`, `backdrop-filter: blur(10–20px)`, `border: 1px solid rgba(...)`, *light source reflection*, dan validasi kontras `≥ 4.5:1`). Pendekatan ini memberi kesan modern dan ringan tanpa mengorbankan ketegasan keterbacaan *dashboard* B2B.

#### Token Target `glass.*` (Untuk Ditambahkan ke `src/theme.ts`)

| Token | Latar (*Fill*) | Blur & Saturasi | Border Halus | Pasangan Teks Aman | Penggunaan Utama |
|---|---|---|---|---|---|
| `glass.light` | `rgba(255, 255, 255, 0.74)` | `blur(14px) saturate(140%)` | `1px solid rgba(255, 255, 255, 0.65)` (garis tepi luar `rgba(230, 232, 224, 0.80)`) | `#1E241B` / `#4E5649` | *Sticky header* terang, *Bottom Nav* mobile, *sticky action bar*, dan *toast*. |
| `glass.navDark` | `rgba(30, 36, 27, 0.38)` | `blur(12px) saturate(135%)` | `1px solid rgba(255, 255, 255, 0.18)` | `#FFFFFF` *(di atas scrim gelap)* | *Floating pill navbar* di atas video/foto hero (target penyempurnaan dari `blur(8px)` di `PublicOrderHero.tsx`). |
| `glass.buttonOnMedia` | `rgba(255, 255, 255, 0.16)` *(hover `0.24`)* | `blur(10px)` | `1px solid rgba(255, 255, 255, 0.32)` | `#FFFFFF` *(wajib di atas scrim ≥ 50%)* | Tombol sekunder di atas media gelap (`Lihat Katalog`, tombol tutup/ikon bulat di atas gambar). |
| `glass.buttonLight` | `rgba(255, 255, 255, 0.68)` *(hover `0.86`)* | `blur(10px)` | `1px solid rgba(230, 232, 224, 0.85)` | `#1E241B` | Tombol sekunder *pill*, filter kategori melayang, dan tombol navigasi ringan di atas kanvas terang. |
| `glass.sageTint` | `rgba(237, 242, 228, 0.72)` | `blur(12px)` | `1px solid rgba(142, 166, 107, 0.32)` | `#4A5A35` / `#1E241B` *(bukan putih)* | *Active pill* halus, *chip* informasi mengambang, dan sorotan botani lembut. |
| `glass.backdrop` | `rgba(30, 36, 27, 0.34)` | `blur(6px)` | — | — | Latar belakang *overlay* `Dialog.Backdrop` / modal detail katalog. |

> **Aturan *Fallback* & *Cross-Browser*:** Selalu sertakan `-webkit-backdrop-filter` berdampingan dengan `backdrop-filter` untuk Safari/iOS, serta *fallback* `@supports not (backdrop-filter: blur(1px))` ke latar hampir solid (`rgba(255, 255, 255, 0.94)` untuk permukaan terang atau `rgba(30, 36, 27, 0.90)` untuk permukaan gelap) dan `@media (prefers-reduced-transparency: reduce)` untuk aksesibilitas.

#### Panduan Penempatan (Cocok vs Hindari)

| Kategori | Elemen UI | Aturan Penerapan |
|---|---|---|
| **Cocok (Direkomendasikan)** | *Navbar* hero & *sticky top bar* | Gunakan `glass.navDark` di atas video/foto hero, lalu beralih ke `glass.light` saat menempel di atas kanvas terang. |
| **Cocok (Direkomendasikan)** | *Bottom Navigation Bar* mobile & *sticky action bar* (`/approvals`) | Gunakan `glass.light` + *shadow* `floating` sehingga konten tetap terasa mengalir di belakang bar tanpa menutupi konteks. |
| **Cocok (Direkomendasikan)** | Tombol sekunder & tombol *pill* melayang | Gunakan `glass.buttonOnMedia` (di atas video/foto) atau `glass.buttonLight` (di atas kanvas terang) dengan *focus ring* `2px` (`#FFFFFF` di media gelap, `#4A5A35` di kanvas terang). |
| **Cocok (Direkomendasikan)** | *Toast*, *popover*, *tooltip*, *Dialog.Backdrop*, & *floating highlight card* | Gunakan `glass.light` (atau `rgba(255, 255, 255, 0.88)` bila memuat angka harga/katalog penting) dan `glass.backdrop` pada *overlay* modal. |
| **Cocok (Direkomendasikan)** | Filter *pill* & *segmented tab container* | Jalur luar boleh memakai `glass.light` atau `glass.sageTint`; tab aktif tetap kontras tinggi (`#1E241B` teks putih atau putih solid). |
| **Hindari (Tetap Solid)** | **Primary CTA** (`Setujui & Kirim Nota`, `1-Click Demo Login`, `Pesan Sekarang`) | Pertahankan solid `#1E241B` (teks `#FFFFFF`) atau solid `#8EA66B` (teks `#1E241B`) agar tidak terlihat samar seperti tombol *disabled*. |
| **Hindari (Tetap Solid)** | Tabel data, angka keuangan (`/ledger`), HPP & Margin, serta kolom `<input>` / `<textarea>` | Pertahankan `#FFFFFF` / `#F3F5EE` solid agar angka `tabular-nums`, label, dan pesan *error* tetap tajam. |
| **Hindari (Tetap Solid)** | Panel `Non-Catalog Lock` (`#FFDCDC`), banner peringatan (`#FFF9D6`), & *badge* status kecil | Warna semantik harus solid agar peringatan kritis langsung menonjol dan rasio kontras ≥ `4.5:1` terjaga. |
| **Hindari (Performa)** | Tumpukan kaca > 2 lapis & blur pada puluhan kartu katalog grid | Jangan memberi `backdrop-filter` pada setiap kartu foto katalog (`12+` kartu) karena membebani GPU mobile; cukup terapkan pada elemen *chrome*/navigasi & *overlay*. |

#### Contoh Properti Chakra UI v3 (Pola Pakai)

```tsx
// Floating Pill Navbar di atas video hero
<Flex
  bg="rgba(30, 36, 27, 0.38)"
  borderWidth="1px"
  borderColor="rgba(255, 255, 255, 0.18)"
  borderRadius="pill"
  css={{
    backdropFilter: "blur(12px) saturate(135%)",
    WebkitBackdropFilter: "blur(12px) saturate(135%)",
  }}
/>

// Tombol sekunder glass di atas kanvas terang
<Button
  rounded="full"
  bg="rgba(255, 255, 255, 0.68)"
  color="fg.default"
  borderWidth="1px"
  borderColor="rgba(230, 232, 224, 0.85)"
  css={{
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
  }}
  _hover={{ bg: "rgba(255, 255, 255, 0.88)" }}
  _focusVisible={{
    outline: "2px solid",
    outlineColor: "brand.focusRing",
    outlineOffset: "2px",
  }}
/>
```

---

## 3. Tipografi, Spasi, & Elevation

### 3.1 Pasangan Huruf (*Font Pairing*)
- **UI & Body (`Plus Jakarta Sans` — weights 400, 500, 600, 700):** Bersih, ramah, sangat nyaman dibaca di antarmuka berbahasa Indonesia, dan jelas untuk angka serta tabel operasional.
- **Display Accent Opsional (`Lora` — weights 500, 600):** Digunakan terbatas pada judul merek halaman *login*, sapaan toko di `/order/[storeSlug]`, dan *header* Nota PDF agar menghadirkan nuansa hangat butik bunga tanpa mengorbankan keterbacaan *dashboard*.
- **Monospace (`JetBrains Mono` atau bawaan sistem):** Khusus untuk kode pesanan (`BLM-20261221-01`), durasi eksekusi (`240ms`), dan *payload* JSON ringkas pada *Live Agent Reasoning Log*.

### 3.2 Skala Tipografi
| Peran | Ukuran | Berat | Line Height | Catatan |
|---|---|---|---|---|
| Page Title (`h1`) | `24px–28px` | `700` | `1.2` | Maks. 1 baris pendek di atas layar |
| Section Heading (`h2`) | `18px–20px` | `600` | `1.3` | Judul kartu utama & *Decision Card* |
| Card / Item Title (`h3`) | `15px–16px` | `600` | `1.4` | Nama bunga, mode order, tahap agen |
| Body / Input | `14px–16px` | `400` | `1.5` | Minimal `16px` pada `<input>` di mobile agar tidak *auto-zoom* di iOS |
| Metadata / Badge | `12px–13px` | `500` | `1.4` | Jangan gunakan teks `< 12px` untuk konten informatif |

### 3.3 Spasi, Sudut, & Bayangan
- **Grid spasi:** Kelipatan `4px` / `8px` (`gap: 16px` antar kartu mobile, `20px–24px` desktop; *padding* kartu `20px–24px`).
- **Radius:** Kartu `20px`, kontainer/hero `24px`, input `14px`, tombol aksi utama & *badge* `9999px` (*pill*).
- **Elevation (Natural Soft Shadows):**
  - Kartu default: `0 2px 10px rgba(30, 36, 27, 0.04)` + `1px solid #E6E8E0`.
  - Kartu melayang / *sticky bar* / modal: `0 12px 32px rgba(30, 36, 27, 0.08)`.

---

## 4. Pemetaan Komponen Siap Pakai (Chakra UI v3 + Lucide + Motion)

Sesuai prinsip efisiensi dan keterawatan, seluruh antarmuka wajib memakai komponen siap pakai **Chakra UI v3**, ikon **Lucide React** (tanpa emoji sebagai ikon antarmuka), dan **Motion (`motion/react`)**—tanpa membuat komponen primitif dari nol.

| Elemen UI Arumpuspa | Komponen Chakra UI v3 | Ikon (Lucide) | Catatan Visual & Perilaku |
|---|---|---|---|
| **Tombol Utama (`Approve`, `1-Click Demo Login`)** | `Button` (`rounded="full"`, `bg="brand.solid"`, `color="white"`, min height `44px`) | `Check`, `Sparkles`, `ArrowRight` | Diperbolehkan *icon button* bulat `44px` beraksen `#8EA66B` (teks/ikon `#1E241B`) di sebelah kanan seperti gaya *Soft Garden*. |
| **Tombol Sekunder / Tolak (`Edit`, `Reject`)** | `Button` `variant="outline"` / `bg="status.danger.bg"`, `color="status.danger.fg"` | `Pencil`, `X` | Wajib menampilkan *feedback* konfirmasi/dialog singkat saat menolak pesanan. |
| **Badge Status & Tahap Model** | `Badge` (`rounded="full"`, `px="3"`, `py="1"`) | `Clock`, `Lock`, `AlertTriangle`, `Cpu` | Selalu pasangkan ikon + teks (bukan warna saja). |
| **Mini KPI Ring (Margin %, Slot, Stok Aman)** | `ProgressCircle` (Chakra UI v3) | — | Diameter `44px–52px`, *track* `#EDF2E4`, *range* `#8EA66B` (atau `#D8A2A2` / `#7D5A1F` saat berisiko). |
| **Tab Mode & Filter (`Semua / Menunggu / Dikonfirmasi`, `Stok / Draf Restock`)** | `Tabs` / `SegmentGroup` (`rounded="full"`) | `Inbox`, `Package`, `RefreshCw` | *Active pill* putih atau `#1E241B` teks putih di dalam jalur `#F3F5EE`. |
| **Kartu Keputusan HITL (`Decision Card`)** | `Card`, `Stack`, `Separator`, `Alert`, `Collapsible` | `ShieldCheck`, `Lock`, `AlertCircle` | Menampilkan perbandingan permintaan vs racikan AI, *warning banner* `#FFF9D6`/`#FFDCDC`, dan kunci *Non-Catalog*. |
| **Live Agent Reasoning Log** | `Timeline` / `Steps` + `Collapsible` (untuk detail JSON) | `Bot`, `Search`, `Calculator`, `CalendarCheck` | Menampilkan 3 tahap model (`Triage`, `Orchestrator`, `Composer`), nama model, dan `ms`. |
| **Formulir & Stock Opname** | `Field`, `Input`, `Textarea`, `NumberInput`, `NativeSelect` | `Plus`, `Minus`, `Edit3` | Label selalu terlihat di atas *field* (bukan *placeholder* saja); pesan *error* langsung di bawah *field*. |
| **Notifikasi Aksi (`Saved`, `Email Sent`, `Restock Approved`)** | `Toaster` / `Toast` (Chakra UI v3) | `CheckCircle2`, `MailCheck`, `AlertTriangle` | Konfirmasi eksplisit setiap aksi berhasil atau gagal. |
| **Tabel Stok, Katalog, & Pembukuan** | `Table` dalam `Table.ScrollArea` (mobile card fallback) | `Download`, `Send`, `Filter` | Kolom angka rata kanan + `tabular-nums`. |
| **Modal Konfirmasi Tolak / Reset Demo / Daftar Toko** | `Dialog` | `RotateCcw`, `Trash2`, `Store` | Fokus keyboard terkunci rapi di dalam dialog; tombol `Esc` menutup modal. |

---

## 5. Sistem Animasi (Motion — `motion/react`)

Seluruh aplikasi dibungkus **`<MotionConfig reducedMotion="user">`** di *root provider* (`components/ui/provider.tsx`) agar preferensi `prefers-reduced-motion` pengguna otomatis dihormati.

### 5.1 Prinsip & Batasan Performa
- Hanya animasikan properti GPU (`transform` dan `opacity`); hindari menganimasikan `width`, `height`, `top`, atau `left` yang memicu *layout thrashing*.
- Transisi harus membantu orientasi spasial dan umpan balik status agen—bukan dekorasi berlebihan yang memperlambat *live demo*.

### 5.2 Katalog Micro-Interactions Wajib
| Interaksi | Implementasi (`motion/react`) | Durasi / Easing | Tujuan UX |
|---|---|---|---|
| **Transisi Halaman & Masuk Kartu** | `initial={{ opacity: 0, y: 10 }}` → `animate={{ opacity: 1, y: 0 }}` | `0.28s`, `[0.22, 1, 0.36, 1]` | Nuansa tenang & ringan saat berpindah rute atau memuat kartu. |
| **Langkah *Live Agent Reasoning Log*** | `AnimatePresence` + `staggerChildren: 0.08` | `0.25s` per langkah | Memperlihatkan secara visual agen sedang mengeksekusi *tool calling* satu per satu hingga berhenti di `PENDING_APPROVAL`. |
| **Indikator *Scanning / Analyzing*** | `opacity` / `scale` pulse lembut pada titik status `#8EA66B` | `1.4s` *loop* (berhenti saat selesai) | Memberi umpan balik hidup saat menunggu respons LLM API. |
| **Membuka Kunci *Non-Catalog Lock*** | Transisi halus *badge* `#FFDCDC` → `#EDF2E4` + *spring* halus pada tombol `Approve` | `type: "spring", stiffness: 380, damping: 28` | Momen kepuasan visual (*aha moment*) saat penjual selesai mengisi harga item non-katalog. |
| **Konfirmasi *Approve* / *Restock*** | `whileTap={{ scale: 0.97 }}` pada tombol utama + *exit* kartu halus | `0.15s–0.2s` | Umpan balik taktil instan di desktop & ponsel. |

---

## 6. Tata Letak & Rancangan Halaman Inti (Responsive)

### 6.1 Navigasi Utama
- **Desktop (`>= 1024px`):** Sidebar kiri ringkas (`240px`, latar putih border `#E6E8E0`) berisi logo **Arumpuspa**, nama toko aktif + tombol **Salin Link Order Bio**, dan **5 menu utama**: `Inbox`, `Approval` (dengan *badge* jumlah `PENDING_APPROVAL`), `Inventory`, `Ledger`, serta tombol `Reset Demo` (khusus toko demo) di bagian bawah.
- **Mobile (`< 768px`):** Header atas ringkas + **Bottom Navigation Bar** tetap (4 tab utama: `Inbox`, `Approval`, `Stok`, `Ledger` — tinggi `64px` + *safe area*), menghindari menu berjejal.

### 6.2 Ringkasan Tata Letak per Halaman

1. **`/login` (Akses B2B & 1-Click Demo):**
   - *Split layout* bersih (mobile bertumpuk): sisi kiri menampilkan ilustrasi/kartu hero bernuansa *Soft Garden* dengan sapaan hangat dan ringkasan 3 langkah kolaborasi AI–Manusia; sisi kanan memuat kartu putih dengan **CTA utama `1-Click Demo Login`** (toko demo siap pakai) dan tab **`Daftar Toko Baru`** / **`Masuk`**.
2. **`/order/[storeSlug]` (Public Store Order Link — Bio Instagram):**
   - Dirancang *mobile-first* (lebar konten maks. `560px`, nuansa kartu butik dengan aksen judul `Lora`).
   - Menampilkan identitas toko, kartu *preview* paket acuan yang bisa diklik sebagai inspirasi, serta formulir ringan: Nama, Email *(untuk Nota PDF)*, Kontak/IG *(opsional)*, Tanggal/Jam Ambil, dan kolom pesan bebas bergaya chat + tombol *pill* `Kirim Permintaan Pesanan`.
   - Setelah terkirim, tampil halaman sukses lembut dengan nomor referensi dan status *"Sedang ditinjau penjual"*.
3. **`/inbox` (Chat Intake, 3 Preset Simulator, & Live Agent Log):**
   - *Desktop 2 kolom (45% / 55%):* Kiri = kotak *paste* chat DM/WA + **3 kartu tombol *Preset Simulator*** *(Custom Budget 80k, Paket 50k Full Crochet, Request Bunga Non-Katalog)* + riwayat pesan masuk (termasuk dari link publik `/order/[storeSlug]`); Kanan = **Panel *Live Agent Reasoning Log*** yang langsung hidup menampilkan alur `Triage → Orchestrator Tools → Composer → PENDING_APPROVAL` lengkap dengan nama model, durasi `ms`, dan tautan `Tinjau & Setujui →`.
4. **`/approvals` (Human-in-the-Loop Decision Gate):**
   - Baris atas menampilkan daftar antrean `PENDING_APPROVAL` dan 3 **Mini KPI Ring** (*Margin %*, *Kesiapan Stok*, *Sisa Slot Hari Ambil*).
   - **Decision Card** utama (maks. informasi penting tanpa penuh):
     - Header status (`PENDING_APPROVAL` / `LOCKED — Non-Catalog`) + *countdown/pickup time*.
     - Grid 2 kolom: kiri = pesan asli pembeli + racikan AI & bahan terpakai (termasuk *waste buffer* kertas `0,5 lembar`); kanan = ringkasan finansial tegas (**Harga Jual**, **HPP 30% Bahan + Overhead**, **Laba Bersih Rp & %**), peringatan (`LOW_STOCK_SCRAP_CHECK`, margin tipis, substitusi), serta editor draf balasan chat & email penerima Nota PDF.
     - Jika ada item *non-catalog*, muncul kotak berlatar `#FFDCDC` untuk mengisi **Harga Jual, Estimasi Modal, & Menit Kerja** yang langsung membuka kunci tombol `Approve`.
     - *Action bar* bawah (*sticky* di mobile): **`Tolak`**, **`Edit & Setujui`**, dan tombol *pill* hitam **`Setujui & Kirim Nota`**.
5. **`/inventory` (Bahan Baku, Katalog, & Draf Restock HITL ke-2):**
   - Menggunakan *segmented tabs*: **`Stok Bahan`**, **`Katalog Buket`**, dan **`Draf Restock AI`** (dengan *badge* angka jika ada draf menunggu).
   - Tabel stok menyorot bahan `<= min_stock` dengan *pill* `#FFF9D6` / `#FFDCDC` + tombol *quick stock opname* (`+` / `-` atau input desimal `0,5`).
   - Tab *Draf Restock AI* menampilkan kartu rekomendasi belanja bahan menipis beserta estimasi biaya dan tombol `Setujui Restock` (otomatis menambah stok & mencatat `RESTOCK_EXPENSE`).
6. **`/ledger` (Pembukuan Otomatis, Nota PDF, & Slot Produksi):**
   - Baris atas: 4 kartu ringkasan bersih (**Omzet**, **Total HPP**, **Belanja Restock**, **Laba Bersih**).
   - Daftar transaksi terkonfirmasi lengkap dengan *badge* status bayar (`UNPAID` / `DP` / `PAID`), status kirim email (`SENT` / `FAILED` / `SKIPPED`), tombol **`Unduh Nota PDF`**, dan tombol **`Kirim Ulang Email`** jika gagal.
   - Panel/tab ringkas **Kapasitas Produksi Harian** menampilkan rasio `booked_bouquets / max_bouquets` dan `booked_minutes / max_craft_minutes` menggunakan *progress bar* Sage/Rose.

---

## 7. Checklist Kualitas UI/UX & Aksesibilitas (Pre-Implementation)

- [ ] Seluruh teks informatif memenuhi rasio kontras minimum **4.5:1** (`#1E241B` / `#4A5A35` / `#8E5252` / `#7D5A1F` — tidak ada teks putih di atas `#8EA66B` atau `#D8A2A2`).
- [ ] Seluruh indikator status menyertakan **ikon + label teks** (tidak bergantung pada warna semata).
- [ ] Tidak ada penggunaan emoji sebagai ikon UI; seluruh ikon menggunakan **Lucide React** SVG yang seragam (`strokeWidth={1.75}`).
- [ ] Seluruh target sentuh/tombol minimal **`44×44px`** di layar mobile dengan jarak aman antar tombol.
- [ ] Seluruh animasi **Motion** berada di dalam `<MotionConfig reducedMotion="user">` dan hanya menganimasikan `transform` / `opacity`.
- [ ] Seluruh elemen *glassmorphism* hanya dipakai pada *navbar*, *bottom/sticky bar*, tombol sekunder/melayang, *toast*, dan *overlay* (`backdrop-filter` + `-webkit-backdrop-filter` + *fallback* solid & `prefers-reduced-transparency`), tanpa menurunkan keterbacaan angka/tabel, **Primary CTA**, atau melanggar kontras **4.5:1**.
- [ ] Seluruh *input* memiliki `<label>` terlihat jelas, pesan *error* tepat di bawah kolom, dan *input* mobile berukuran minimal `16px`.
- [ ] Fokus keyboard terlihat jelas (`focusRing` `#4A5A35`) pada seluruh tombol, tab, dialog, dan kolom input.
- [ ] Responsif tanpa *horizontal scroll* pada lebar layar `375px`, `768px`, `1024px`, dan `1440px`.
- [ ] Seluruh data contoh, avatar/foto hero, dan *placeholder* menggunakan data sintetis/fiktif atau aset berlisensi terbuka dengan atribusi.

---

## 8. Out of Scope

- Dukungan **Dark Mode** pada versi MVP (dikunci ke *Light Mode* agar konsistensi palet *Soft Garden* maksimal).
- Editor kustomisasi warna merek/tema per toko B2B.
- Visualisasi *drag-and-drop* kanvas buket 2D/3D atau *camera AR scanner* (ilustrasi botani hanya bersifat visual pendukung ringan).
- Penggunaan Tailwind CSS berdampingan dengan Chakra UI v3.
- *Glassmorphism* penuh (*all-glass dashboard*) pada tabel keuangan, formulir *stock opname*, atau setiap kartu grid katalog (menurunkan keterbacaan dan performa GPU mobile).
