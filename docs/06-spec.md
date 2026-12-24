# Technical Specification — Arumpuspa

- **Versi:** 1.1
- **Tanggal:** 2026-12-21
- **Status:** Approved
- **Penulis:** Tim Produk & Engineering
- **Referensi:** [project-context.md](./project-context.md), [03-scope.md](./03-scope.md), [04-prd.md](./04-prd.md), [05-design.md](./05-design.md)

---

## TL;DR

Dokumen ini menjabarkan spesifikasi teknis *end-to-end* untuk **Arumpuspa**—aplikasi web B2B *multi-store* berbasis *Agentic AI* dengan *Human-in-the-Loop* bagi usaha mikro buket bunga dan *custom gift*. *Frontend* (**Vite + React + TypeScript + Chakra UI v3 + Motion**) dan *backend* (**Hono + TypeScript**) **disatukan dalam satu repositori dan satu *deployment* Vercel** (*same-origin*, `/api/*` via `@hono/vercel`), terhubung ke basis data **Turso (libSQL + Drizzle ORM)**, penyimpanan berkas/CDN **ImageKit.io** (`@imagekit/nodejs`), **Groq API** (*3-stage multi-model routing* + *fallback*), dan **Resend** (`resend`) untuk pengiriman Nota/Bukti Pengambilan PDF via email. Bagian paling kritis adalah **isolasi data per `store_id`**, **komputasi stok/HPP deterministik di backend**, **kunci *Non-Catalog Lock***, serta **transaksi atomik pasca-*Approve***.

---

## 1. Ringkasan Arsitektur & Tech Stack

- **Tujuan:** Memproses pesan pesanan buket *custom* tidak terstruktur (via tautan toko publik `/order/:storeSlug`, *paste* chat DM/WA, preset simulator, atau webhook) menjadi keputusan harga/HPP, validasi stok pecahan + *waste buffer*, dan jadwal pengerjaan dalam `< 60 detik`, dengan kendali persetujuan manusia sebelum eksekusi permanen.
- **Tech Stack Terkunci:**

| Lapisan | Teknologi & Pustaka Utama | Alasan & Peran |
|---|---|---|
| **Frontend** | Vite + React 18/19 + TypeScript + React Router + TanStack Query | SPA cepat, disajikan sebagai aset statis `dist/` dari Vercel. |
| **UI & Animasi** | Chakra UI v3 (`@chakra-ui/react`) + Motion (`motion/react`) + Lucide React | Sistem *styling* tunggal **Soft Garden** (tanpa Tailwind CSS), aksesibel, dan siap pakai. |
| **Backend API** | Hono + TypeScript + `@hono/vercel` + `@hono/zod-validator` + `zod` | Berjalan satu *deployment* dengan Vite di Vercel Functions (`/api/*`, *same-origin*). |
| **Database & ORM** | Turso (`@libsql/client`) + Drizzle ORM (`drizzle-orm/libsql`) | *Serverless SQLite/libSQL*, latensi rendah, mendukung `db.transaction` atomik. |
| **LLM / AI Agent** | Groq API (`groq-sdk`) — *3-Stage Multi-Model Routing* | Inferensi super cepat, mendukung *tool calling* & JSON mode (model dikonfigurasi via `.env`). |
| **CDN & File Host** | ImageKit.io (`@imagekit/nodejs`) | Penyimpanan & CDN untuk foto katalog opsional serta berkas **Nota/Bukti Pengambilan PDF**. |
| **Generator PDF** | `pdfkit` atau `@react-pdf/renderer` (sisi server) | Menghasilkan *buffer* PDF Nota untuk diunggah ke ImageKit.io dan dilampirkan ke email. |
| **Email Service** | **Resend** (`resend`) | Mengirim ringkasan & lampiran Nota PDF (+ tautan ImageKit) ke email pembeli pasca-*Approve*. |

### Diagram Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Client["Frontend (Vite + React + Chakra UI v3)"]
        Public["/order/:storeSlug"]
        Dash["Dashboard Penjual (/inbox, /approvals, /inventory, /ledger)"]
    end

    subgraph API["Backend Server (Hono + TypeScript)"]
        Auth["Auth & Tenant Guard (store_id)"]
        Intake["Order Intake & Webhook"]
        Agent["3-Stage Groq Agent Loop"]
        Rules["Deterministic Business Rules Engine"]
        Exec["Atomic Commit & Restock Service"]
        Pdf["PDF Generator Service"]
    end

    subgraph Ext["Data & Layanan Eksternal"]
        Turso[("Turso DB (libSQL + Drizzle)")]
        Groq["Groq API (Multi-Model)"]
        IK["ImageKit.io CDN"]
        Mail["Email Service (SMTP / Resend)"]
        N8N["Konektor Opsional (n8n WA)"]
    end

    Public --> Intake
    Dash --> Auth
    Auth --> Intake
    Auth --> Exec
    N8N -. opsional .-> Intake
    Intake --> Agent
    Agent <--> Groq
    Agent --> Rules
    Rules <--> Turso
    Exec <--> Turso
    Exec --> Pdf
    Pdf --> IK
    Exec --> Mail
    Exec -. opsional callback .-> N8N
```

### Pemetaan Multi-Model Groq (Dikonfigurasi via `.env`)

| Tahap | Env Variable | Rekomendasi Model Groq | Fungsi |
|---|---|---|---|
| **Tahap 1 — Fast Triage** | `GROQ_MODEL_TRIAGE` | `openai/gpt-oss-20b` | Klasifikasi cepat `ORDER_REQUEST` vs `FAQ_GREETING` (JSON mode). |
| **Tahap 2 — Reasoning & Tool Calling** | `GROQ_MODEL_ORCHESTRATOR` | `openai/gpt-oss-120b` | Ekstraksi detail + *adaptive tool calling loop* (dukung *parallel tool use*). |
| **Cadangan Tahap 2 (*Fallback*)** | `GROQ_MODEL_FALLBACK` | `qwen/qwen3.8-27b` | Dipanggil otomatis jika model utama gagal/429 (*set `parallel_tool_calls: false`*). |
| **Tahap 3 — Reply & Restock Composer** | `GROQ_MODEL_COMPOSER` | `openai/gpt-oss-20b` | Menyusun draf balasan DM/WA ramah & ringkasan draf belanja *restock*. |

> *Catatan sinkronisasi 2026-12-24:* Model `llama-3.1-8b-instant` & `llama-3.3-70b-versatile` tidak tersedia pada akun Groq proyek sehingga default `server/env.ts` & `.env.example` diselaraskan ke model aktif terverifikasi di atas.

---

## 2. Aktor

| Aktor | Deskripsi | Hak Akses Utama |
|---|---|---|
| **Pembeli (Guest)** | Calon pelanggan dari bio Instagram/tautan toko. | Mengakses `/order/:storeSlug`, melihat ringkasan katalog publik toko, mengirim permintaan pesanan tanpa login. |
| **Penguji / Demo Visitor** | Evaluator atau calon pengguna yang mencoba aplikasi. | Menekan *1-Click Demo Login*, menjalankan 3 skenario preset, menguji HITL & unduh PDF, menekan *Reset Data Demo*. |
| **Penjual (Store Owner)** | Pemilik toko bunga B2B terdaftar. | Mengelola stok bahan, katalog, *inbox*, *approval* pesanan, *restock*, pembukuan, dan tautan order milik `store_id`-nya sendiri. |
| **Groq LLM API** | Layanan inferensi AI eksternal. | Klasifikasi intent, pemanggilan *tool* adaptif, penyusunan draf balasan & ringkasan *restock*. |
| **ImageKit.io CDN** | Layanan penyimpanan & distribusi berkas. | Menyimpan berkas Nota PDF dan foto katalog opsional serta menyediakan URL publik. |
| **Email Service** | Penyedia pengiriman email (SMTP/Resend). | Mengirim Nota/Bukti Pengambilan PDF ke alamat email pembeli pasca-*Approve*. |
| **Konektor Eksternal (Opsional)** | Sistem webhook opsional (mis. `n8n` + WA Bisnis). | Mengirim pesan ke webhook *intake* dan menerima callback status order. |

---

## 3. Use Case Diagram

```mermaid
flowchart LR
    Guest([Pembeli])
    Seller([Penjual / Demo])
    Groq([Groq API])
    IK([ImageKit.io])
    Mail([Email Service])
    ExtWH([Webhook / n8n Opsional])

    subgraph SYS["Sistem Arumpuspa (B2B Multi-Store)"]
        UC1("UC1: Kirim pesanan via link toko")
        UC2("UC2: Masuk demo / Daftar toko baru")
        UC3("UC3: Kelola stok & katalog")
        UC4("UC4: Input chat / Jalankan simulator")
        UC5("UC5: Jalankan agen multi-model & log")
        UC6("UC6: Tinjau & putuskan HITL Gate")
        UC7("UC7: Catat ledger & potong stok atomik")
        UC8("UC8: Terbitkan Nota PDF & kirim email")
        UC9("UC9: Setujui draf restock AI")
        UC10("UC10: Reset data demo")
    end

    Guest --- UC1
    Seller --- UC2
    Seller --- UC3
    Seller --- UC4
    Seller --- UC6
    Seller --- UC9
    Seller --- UC10
    ExtWH -. opsional .-> UC4

    UC1 -. include .-> UC5
    UC4 -. include .-> UC5
    UC5 --- Groq
    UC6 -. include .-> UC7
    UC6 -. include .-> UC8
    UC7 -. extend .-> UC9
    UC8 --- IK
    UC8 --- Mail
```

| ID | Use Case | Aktor | Prasyarat | Hasil | Prioritas |
|---|---|---|---|---|---|
| **UC1** | Kirim pesanan via link toko (`/order/:storeSlug`) | Pembeli | Toko dengan slug valid aktif | Pesanan masuk ke `orders` (`PENDING_APPROVAL`) & agen berjalan | Must |
| **UC2** | Masuk demo 1-klik / Daftar toko baru | Penjual / Demo | - | Sesi aktif terikat `store_id`; toko baru mendapat *auto-seed* template | Must |
| **UC3** | Kelola stok bahan pecahan & katalog BOM | Penjual | Sesi aktif | Data `materials` & `catalog_items` toko terbarui | Must |
| **UC4** | Input chat bebas / jalankan 3 preset / webhook | Penjual / ExtWH | Sesi aktif (atau token webhook) | Pesan diterima untuk diproses agen | Must |
| **UC5** | Jalankan agen multi-model & catat *reasoning log* | Sistem + Groq | Pesan valid diterima | `agent_runs` terisi, `orders` berhenti di `PENDING_APPROVAL` | Must |
| **UC6** | Tinjau, edit, setujui, atau tolak pesanan (HITL) | Penjual | Order berstatus `PENDING_APPROVAL`; item *non-catalog* sudah diberi harga | Order menjadi `CONFIRMED` atau `REJECTED` | Must |
| **UC7** | Eksekusi transaksi atomik (stok, slot, ledger) | Sistem | Transisi *Approve* berhasil | Stok terpotong, slot terkunci, `ledger_entries` tercatat | Must |
| **UC8** | Terbitkan Nota PDF (ImageKit) & kirim email | Sistem + IK + Mail | Order `CONFIRMED` | URL PDF tersedia, status email tercatat (`SENT`/`FAILED`/`SKIPPED`) | Must |
| **UC9** | Tinjau & setujui draf *restock* proaktif | Penjual | Ada bahan `stock_qty <= min_stock` | Stok bertambah & `RESTOCK_EXPENSE` masuk ledger | Must |
| **UC10** | Reset data demo | Penjual (Demo) | Sesi milik toko `is_demo = true` | Data toko demo kembali ke *seed* awal | Must |

---

## 4. User Flow

### 4.1 Akses Toko & Pengiriman Pesanan Publik

```mermaid
flowchart TD
    A(["Buka Arumpuspa"]) --> B{"Siapa pengguna?"}
    B -- Pembeli dari Bio IG --> C["Buka /order/:storeSlug"]
    C --> D{"Slug toko valid?"}
    D -- Tidak --> E["Halaman 404 ramah"]
    D -- Ya --> F["Isi nama, email, tanggal ambil, & pesan"]
    F --> G["Klik Kirim Permintaan"]
    G --> H{"Validasi form OK?"}
    H -- Tidak --> F
    H -- Ya --> I["Tampil nomor referensi: Menunggu ditinjau penjual"]

    B -- Penjual / Penguji --> J{"Sudah login?"}
    J -- Belum --> K["Layar /login"]
    K --> L{"Pilih aksi"}
    L -- "1-Click Demo" --> M["Auto-login toko demo"]
    L -- Daftar Toko --> N["Isi form & auto-seed template"]
    L -- Masuk --> O["Verifikasi email & password"]
    M --> P["Dashboard /inbox"]
    N --> P
    O --> P
    J -- Sudah --> P
```

### 4.2 Pemrosesan Pesanan, HITL Approval, Nota PDF, & Restock

```mermaid
flowchart TD
    A(["Penjual di /inbox"]) --> B{"Sumber pesanan?"}
    B -- "Paste / Preset" --> C["Klik Proses dengan AI"]
    B -- "Dari /order/:slug" --> D["Pilih pesanan menunggu"]
    C --> E["Panel Live Agent Reasoning Log berjalan"]
    E --> F{"Intent ORDER_REQUEST?"}
    F -- Tidak / FAQ --> G["Tampil draf balasan info tanpa order"]
    F -- Ya --> H["Agen berhenti di PENDING_APPROVAL"]
    D --> H
    H --> I["Buka /approvals Decision Card"]
    I --> J{"Ada item non-katalog?"}
    J -- Ya --> K["Tombol Approve terkunci: isi harga & menit kerja"]
    K --> J
    J -- Tidak --> L{"Keputusan penjual"}
    L -- Tolak --> M["Isi alasan -> REJECTED (tanpa efek stok)"]
    L -- "Approve / Edit & Approve" --> N["DB Transaction: stok, slot, ledger"]
    N --> O["Nota PDF siap + Email terkirim (atau retry)"]
    O --> P{"Ada bahan <= min_stock?"}
    P -- Ya --> Q["Draf Restock muncul di /inventory"]
    P -- Tidak --> R(["Selesai di /ledger"])
    Q --> R
```

---

## 5. Activity Diagram (Proses Inti Agen & Validasi Bisnis)

```mermaid
flowchart TD
    S(["Mulai: Pesan Diterima"]) --> T1

    subgraph Groq["Groq Multi-Model"]
        T1["Tahap 1 (flash/8b): Klasifikasi Intent"]
        T2["Tahap 2 (70b / fallback): Ekstrak & Pilih Tool"]
        T3["Tahap 3 (8b): Susun Draf Balasan"]
    end

    subgraph Backend["Hono Backend + Deterministic Rules"]
        B1{"Intent = ORDER_REQUEST?"}
        B2["Tool: check_catalog_and_rules"]
        B3["Tool: compose_or_validate_bouquet"]
        B4["Tool: check_inventory_with_waste"]
        B5{"Stok cukup?"}
        B6["Tool: find_material_substitution"]
        B7["Tool: check_craft_time_and_slots"]
        B8["Tool: create_approval_checkpoint"]
        B9[("Simpan agent_runs + orders PENDING")]
    end

    subgraph Seller["Penjual (HITL Gate)"]
        U1["Tinjau Decision Card & Warning"]
        U2{"Non-catalog sudah dihargai?"}
        U3["Input harga & craft_minutes"]
        U4{"Approve atau Reject?"}
    end

    T1 --> B1
    B1 -- Tidak --> T3 --> F0(["Selesai: Draf FAQ"])
    B1 -- Ya --> T2
    T2 --> B2 --> B3 --> B4 --> B5
    B5 -- Tidak --> B6 --> B7
    B5 -- Ya --> B7
    B7 --> T3 --> B8 --> B9 --> U1
    U1 --> U2
    U2 -- Belum --> U3 --> U2
    U2 -- Sudah --> U4
    U4 -- Reject --> F1(["Selesai: REJECTED"])
    U4 -- Approve --> F2(["Lanjut: Post-Approval Execution"])
```

**Aturan Bisnis Wajib yang Muncul dari Diagram:**
1. LLM **dilarang** menghitung uang, stok pecahan, atau menit kerja secara mandiri—semua angka berasal dari `Deterministic Rules Engine` di backend.
2. Stok, slot produksi, dan `ledger_entries` **tidak pernah diubah** selama status masih `PENDING_APPROVAL` atau ketika `REJECTED`.
3. `Non-Catalog Lock` wajib aktif di **backend dan frontend** (`Approve` mengembalikan `409 Conflict` jika masih ada item `is_non_catalog = 1` tanpa harga & `craft_minutes`).

---

## 6. Sequence Diagram (Post-Approval Atomik, PDF, Email, & Restock)

```mermaid
sequenceDiagram
    actor Seller as Penjual
    participant FE as Vite Frontend
    participant API as Hono Backend
    participant DB as Turso DB (Drizzle)
    participant IK as ImageKit.io
    participant Mail as Email Service
    participant Groq as Groq API

    Seller->>FE: Klik "Setujui & Kirim Nota"
    FE->>API: POST /api/orders/:id/approve
    API->>API: Validasi auth, store_id, & Non-Catalog Lock
    API->>DB: db.transaction()
    alt Stok & slot masih cukup
        DB-->>API: Order CONFIRMED, stok terpotong, slot & ledger tersimpan
        API->>API: Deteksi bahan <= min_stock
        opt Ada bahan menipis
            API->>Groq: Ringkas alasan draf restock (Tahap 3)
            Groq-->>API: Ringkasan singkat
            API->>DB: Insert restock_drafts (PENDING_APPROVAL)
        end
        API->>API: Generate Buffer Nota PDF
        API->>IK: files.upload(pdfBuffer)
        alt Upload ImageKit berhasil
            IK-->>API: invoicePdfUrl
        else Upload gagal
            IK-->>API: error (fallback endpoint stream PDF lokal)
        end
        API->>DB: Simpan invoicePdfUrl
        opt Email pembeli tersedia
            API->>Mail: Kirim email + tautan/lampiran Nota PDF
            alt Kirim berhasil
                Mail-->>API: OK
                API->>DB: Update email_status = SENT
            else Kirim gagal
                Mail-->>API: Error
                API->>DB: Update email_status = FAILED (order tetap CONFIRMED)
            end
        end
        API-->>FE: 200 OK (order, pdfUrl, emailStatus, restockDraft?)
        FE-->>Seller: Toast sukses + link unduh PDF + status email
    else Stok habis / race condition / lock aktif
        DB-->>API: Rollback transaksi
        API-->>FE: 409 Conflict (pesan error jelas)
        FE-->>Seller: Tampilkan alasan gagal tanpa perubahan data
    end
```

---

## 7. Data Model (Turso / libSQL + Drizzle ORM)

> **Catatan Tipe Data SQLite/Turso:** Karena SQLite tidak memiliki tipe `DECIMAL` atau `JSONB` bawaan, seluruh nominal uang disimpan sebagai **`INTEGER` (Rupiah utuh)**, kuantitas stok pecahan (`0.5 lembar`, `1.2 m`) disimpan sebagai **`REAL`** disertai fungsi pembulatan deterministik (`round2`, `ceilHalf`), boolean sebagai **`INTEGER` (`0`/`1`)**, timestamp sebagai **`TEXT` (ISO-8601 UTC)**, dan struktur JSON sebagai **`TEXT` (`mode: 'json'`)** melalui Drizzle ORM.

```mermaid
erDiagram
    STORES ||--o{ USERS : owns
    STORES ||--o{ MATERIALS : stocks
    STORES ||--o{ CATALOG_ITEMS : sells
    STORES ||--o{ ORDERS : receives
    STORES ||--o{ PRODUCTION_SLOTS : schedules
    STORES ||--o{ LEDGER_ENTRIES : records
    STORES ||--o{ RESTOCK_DRAFTS : drafts
    ORDERS ||--|{ ORDER_ITEMS : contains
    CATALOG_ITEMS ||--o{ ORDER_ITEMS : "referenced by"
    ORDERS ||--o{ AGENT_RUNS : logs
    ORDERS ||--o{ LEDGER_ENTRIES : generates
    RESTOCK_DRAFTS ||--o{ LEDGER_ENTRIES : expenses

    STORES {
        text id PK
        text slug UK
        text name
        integer is_demo
        integer daily_capacity_default
        integer daily_minutes_default
        real target_margin_pct
        text created_at
    }
    USERS {
        text id PK
        text store_id FK
        text email UK
        text password_hash
        text name
        text role
        text created_at
    }
    MATERIALS {
        text id PK
        text store_id FK
        text name
        text category
        text color
        text unit
        real stock_qty
        real min_stock
        integer unit_cost
    }
    CATALOG_ITEMS {
        text id PK
        text store_id FK
        text name
        text item_type
        text craft_type
        integer selling_price
        integer stems_per_pack
        integer craft_minutes
        text bom_recipe_json
        text image_url
        integer is_active
    }
    ORDERS {
        text id PK
        text store_id FK
        text order_code UK
        text source
        text customer_name
        text customer_email
        text customer_contact
        text order_mode
        text raw_chat_text
        text wrapping_color
        text card_text
        text pickup_datetime
        integer service_fee
        integer overhead_fee
        integer total_price
        integer estimated_hpp
        integer estimated_profit
        text payment_status
        text status
        text invoice_pdf_url
        text email_status
        text rejection_reason
        text created_at
    }
    ORDER_ITEMS {
        text id PK
        text order_id FK
        text catalog_item_id FK
        text custom_item_name
        text color
        text craft_type
        integer qty_packs
        integer unit_price
        integer unit_cost_override
        integer craft_minutes_override
        integer is_non_catalog
    }
    PRODUCTION_SLOTS {
        text id PK
        text store_id FK
        text slot_date
        integer max_bouquets
        integer booked_bouquets
        integer max_craft_minutes
        integer booked_minutes
        text notes
    }
    LEDGER_ENTRIES {
        text id PK
        text store_id FK
        text order_id FK
        text restock_draft_id FK
        text entry_type
        integer amount
        text description
        text created_at
    }
    AGENT_RUNS {
        text id PK
        text store_id FK
        text order_id FK
        text status
        text intent_json
        text steps_log_json
        text proposed_composition_json
        text proposed_reply
        text warnings_json
        text reviewed_at
        text created_at
    }
    RESTOCK_DRAFTS {
        text id PK
        text store_id FK
        text source_order_id FK
        text status
        text items_json
        integer estimated_total_cost
        text ai_summary
        text reviewed_at
        text created_at
    }
```

### Indeks & Field Sensitif
- **Indeks wajib:** `stores.slug` (UK), `users.email` (UK), `orders.order_code` (UK), composite index `(store_id, status)` pada `orders` & `restock_drafts`, composite unique `(store_id, slot_date)` pada `production_slots`, index `(store_id, created_at)` pada `ledger_entries`, dan index `(store_id, category)` pada `materials`.
- **Field sensitif (PII / Auth):** `users.password_hash` (hash `scrypt`/`bcrypt`, tidak pernah dikembalikan di response API), `users.email`, `orders.customer_email`, `orders.customer_contact` (wajib 100% sintetis pada akun demo & dokumentasi publik).

---

## 8. State Diagram

### 8.1 Siklus Hidup Pesanan (`orders.status`)

```mermaid
stateDiagram-v2
    [*] --> ANALYZING: Pesan masuk (Order Link / Inbox / Simulator / Webhook)
    ANALYZING --> FAQ_CLOSED: Triage != ORDER_REQUEST (tidak buat order)
    ANALYZING --> PENDING_APPROVAL: Tool loop selesai & checkpoint tersimpan
    PENDING_APPROVAL --> PENDING_APPROVAL: Penjual mengisi harga item non-katalog
    PENDING_APPROVAL --> CONFIRMED: Penjual klik Approve / Edit & Approve (transaksi atomik OK)
    PENDING_APPROVAL --> REJECTED: Penjual klik Reject (dengan alasan)
    CONFIRMED --> IN_PRODUCTION: Penjual mulai merangkai (opsional update)
    IN_PRODUCTION --> COMPLETED: Buket diambil pembeli
    FAQ_CLOSED --> [*]
    REJECTED --> [*]
    COMPLETED --> [*]
```

### 8.2 Siklus Hidup Draf Restock (`restock_drafts.status`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_APPROVAL: Pasca-approve order, ada bahan <= min_stock
    PENDING_APPROVAL --> APPROVED: Penjual klik Setujui Restock (stok + & RESTOCK_EXPENSE)
    PENDING_APPROVAL --> REJECTED: Penjual menolak / tunda belanja
    APPROVED --> [*]
    REJECTED --> [*]
```

---

## 9. API / Interface Contract (Hono REST API)

- **Base path:** `/api`
- **Auth mekanisme:** Session JWT (`Authorization: Bearer <token>` atau HttpOnly cookie `[ASUMSI]`; setiap endpoint terproteksi wajib memuat `storeId` dari token terverifikasi, bukan dari body request).
- **Format error standar:** `{ "ok": false, "error": { "code": "STRING_CODE", "message": "Pesan ramah pengguna" } }`.

| Method | Path | Auth | Request Utama | Response Sukses | Error Umum | Use Case |
|---|---|---|---|---|---|---|
| `GET` | `/health` | Publik | - | `200 { ok: true, db: "ok" }` | `500` | Ops / Monitor |
| `POST` | `/auth/demo` | Publik | - | `200 { token, user, store }` | `500` | UC2 |
| `POST` | `/auth/register` | Publik | `{ storeName, slug, ownerName, email, password }` | `201 { token, user, store }` (+ *auto-seed*) | `400`, `409` slug/email terpakai | UC2 |
| `POST` | `/auth/login` | Publik | `{ email, password }` | `200 { token, user, store }` | `401` kredensial salah | UC2 |
| `GET` | `/auth/me` | Seller | - | `200 { user, store }` | `401` | UC2 |
| `POST` | `/demo/reset` | Demo Seller | - | `200 { ok: true, resetAt }` | `403` bukan toko demo | UC10 |
| `GET` | `/public/stores/:slug` | Publik | - | `200 { store, catalogSummary }` | `404` slug tidak ditemukan | UC1 |
| `POST` | `/public/stores/:slug/orders` | Publik | `{ customerName, customerEmail?, customerContact?, pickupDatetime, rawMessage }` | `201 { orderCode, status: "PENDING_APPROVAL", agentRunId }` | `400`, `404`, `429` rate limit | UC1, UC5 |
| `GET` | `/materials` | Seller | `?category=` | `200 { items }` | `401` | UC3 |
| `POST` | `/materials` | Seller | `{ name, category, color, unit, stockQty, minStock, unitCost }` | `201 { item }` | `400`, `401` | UC3 |
| `PATCH` | `/materials/:id` | Seller | Partial update / `{ stockDelta }` | `200 { item }` | `400`, `404` | UC3 |
| `GET` | `/catalog` | Seller | `?type=&active=` | `200 { items }` | `401` | UC3 |
| `POST` | `/catalog` | Seller | `{ name, itemType, craftType, sellingPrice, stemsPerPack, craftMinutes, bomRecipe, imageUrl? }` | `201 { item }` | `400`, `401` | UC3 |
| `PATCH` | `/catalog/:id` | Seller | Partial update | `200 { item }` | `400`, `404` | UC3 |
| `POST` | `/uploads/sign` | Seller | `{ fileName, folder }` (opsional upload foto katalog) | `200 { uploadParams }` atau `POST /uploads` multipart | `401`, `413` | UC3 |
| `POST` | `/webhooks/chat-intake` | Seller atau `x-webhook-secret` | `{ source, storeSlug?, customerName?, customerEmail?, rawMessage, pickupDatetime? }` | `201 { classification, orderId?, agentRunId, steps, warnings, proposedReply }` | `400`, `401`, `502` LLM gagal | UC4, UC5 |
| `GET` | `/orders` | Seller | `?status=&limit=` | `200 { orders }` | `401` | UC4, UC6 |
| `GET` | `/orders/:id` | Seller | - | `200 { order, items, agentRun, slotStatus }` | `404` (atau beda `store_id`) | UC6 |
| `POST` | `/orders/:id/approve` | Seller | `{ decision, finalServiceFee, finalTotalPrice, customerEmail?, overrideItems?, nonCatalogPricing?, finalReply, paymentStatus }` | `200 { order, invoicePdfUrl, emailStatus, restockDraft? }` | `409` lock aktif / stok kurang | UC6, UC7, UC8 |
| `POST` | `/orders/:id/reject` | Seller | `{ reason, finalReply? }` | `200 { order }` | `404`, `409` bukan PENDING | UC6 |
| `GET` | `/orders/:id/invoice.pdf` | Seller (atau signed token) | - | `200 application/pdf` (redirect CDN / stream fallback) | `404` | UC8 |
| `POST` | `/orders/:id/resend-email` | Seller | `{ customerEmail? }` | `200 { emailStatus }` | `400`, `502` email gagal | UC8 |
| `GET` | `/restock-drafts` | Seller | `?status=` | `200 { drafts }` | `401` | UC9 |
| `POST` | `/restock-drafts/:id/approve` | Seller | `{ adjustedItems? }` | `200 { draft, ledgerEntry }` | `404`, `409` | UC9 |
| `POST` | `/restock-drafts/:id/reject` | Seller | `{ reason? }` | `200 { draft }` | `404`, `409` | UC9 |
| `GET` | `/ledger/summary` | Seller | `?from=&to=` | `200 { revenue, cogsHpp, restockExpense, netProfit, entries, slots }` | `401` | UC7, UC9 |

---

## 10. Struktur Komponen & Folder (Single-Repo Terpadu Vercel)

### 10.1 Pemetaan Kebutuhan ke Pustaka Siap Pakai
| Kebutuhan UI / Fungsi | Pustaka / Komponen Siap Pakai | Catatan |
|---|---|---|
| Layout, Form, Table, Modal, Tabs, Alert, Toast | **Chakra UI v3** (`@chakra-ui/react`) | Seluruh tema token *Soft Garden* ada di `src/theme.ts` (`createSystem`). |
| Mini KPI Progress Ring | Chakra UI v3 `ProgressCircle` | Tidak membuat SVG progress ring manual. |
| Step Log & Animasi Micro-Interaction | Chakra UI v3 `Timeline`/`Collapsible` + **Motion** (`motion/react`) | Dibungkus `<MotionConfig reducedMotion="user">`. |
| Ikonografi | **Lucide React** (`lucide-react`) | Seluruh ikon SVG seragam; tanpa emoji sebagai ikon UI. |
| Routing & Data Fetching Frontend | `react-router-dom` + `@tanstack/react-query` | *Cache invalidation* otomatis pasca-*Approve* / *Restock* / *Reset*. |
| Validasi Skema Bersama (FE ↔ BE) | `zod` + `@hono/zod-validator` | Disimpan di `shared/` agar tipe request/response sinkron tanpa monorepo berat. |
| Adapter Server di Vercel | `@hono/vercel` (`handle`) | Entry `/api/index.ts` melayani seluruh rute `/api/*` di satu proyek Vercel. |
| Database & Transaksi Atomik | `@libsql/client` + `drizzle-orm` | `drizzle-kit` untuk migrasi skema Turso. |
| AI Agent Multi-Model | `groq-sdk` | Membaca `GROQ_MODEL_*` dari `.env` + logika *retry & fallback*. |
| CDN Berkas & Nota PDF | `@imagekit/nodejs` + `pdfkit` / `@react-pdf/renderer` | Server-side upload via `toFile(buffer, fileName)`. |
| Email Nota PDF | `resend` | Kirim email HTML + lampiran `Buffer` PDF (`attachments`) & tautan ImageKit. |
| Hash Password & Auth Token | `hono/jwt` + `bcryptjs` | Aman di runtime Node.js >= 20 LTS. |

### 10.2 Component Tree (Frontend Vite)
- `App` (`ChakraProvider` + `MotionConfig` + `QueryClientProvider` + `BrowserRouter`)
  - `/login` → `LoginPage` (`SoftGardenHeroCard`, `DemoLoginButton`, `AuthTabs`)
  - `/order/:storeSlug` → `PublicOrderPage` (`CatalogHintCards`, `PublicOrderForm`, `OrderReceiptConfirmation`)
  - `AppShell` (Sidebar desktop / BottomNav mobile + `CopyOrderLinkButton` + `ResetDemoDialog`)
    - `/inbox` → `InboxPage` (`PresetSimulatorCards`, `ChatPasteForm`, `IncomingOrderList`, `AgentReasoningLogPanel`)
    - `/approvals` → `ApprovalsPage` (`PendingQueueList`, `KpiRingsBar`, `DecisionCard`, `NonCatalogPricingBox`, `ReplyDraftEditor`, `StickyActionBar`)
    - `/inventory` → `InventoryPage` (`MaterialsTable`, `QuickStockOpnameControl`, `CatalogGrid`, `RestockDraftsPanel`)
    - `/ledger` → `LedgerPage` (`SummaryMetricCards`, `LedgerEntriesTable`, `ProductionSlotsPanel`)

### 10.3 Struktur Folder (Single Repo: Vite + Hono on Vercel)
```text
arumpuspa/
├── package.json                # Dependencies terpadu + scripts dev/build/seed
├── vercel.json                 # Rewrites /api/* -> /api/index, /* -> /index.html
├── vite.config.ts              # Vite + React + proxy /api -> localhost:8787 (dev)
├── tsconfig.json
├── drizzle.config.ts
├── index.html
├── .env.example
├── api/
│   └── index.ts                # Entry Vercel Function (Hono + handle)
├── shared/                     # Zod schemas, DTO types, preset & konstanta domain
├── server/                     # Logika backend Hono (dipisahkan per tanggung jawab)
│   ├── app.ts                  # Inisialisasi Hono basePath('/api'), error handler
│   ├── dev.ts                  # Server lokal (@hono/node-server) port 8787
│   ├── env.ts                  # Validasi env vars pakai Zod
│   ├── db/                     # schema.ts, client.ts (Turso), seed.ts
│   ├── middleware/             # auth.ts (JWT + store_id guard), rateLimit.ts
│   ├── routes/                 # auth, publicOrders, materials, catalog, webhooks, orders, restock, ledger
│   ├── agent/                  # triage.ts, orchestrator.ts, composer.ts, tools.ts (Groq multi-model)
│   ├── domain/                 # pricing.ts, inventoryWaste.ts, slotCheck.ts, budgetComposer.ts (pure deterministic)
│   └── services/               # orderCommit.ts, pdfInvoice.ts, imagekit.ts, mailer.ts (Resend)
├── src/                        # Frontend Vite + React + Chakra UI v3 + Motion
│   ├── main.tsx
│   ├── theme.ts                # Token Soft Garden Chakra UI v3
│   ├── api/                    # Fetch client (/api/* same-origin) & TanStack Query hooks
│   ├── components/             # Layout, AgentReasoningLog, DecisionCard, StatusBadge, KpiRing
│   ├── pages/                  # Login, PublicOrder, Inbox, Approvals, Inventory, Ledger
│   └── router.tsx
└── workflows/                  # (Opsional Should-Have) exported JSON konektor n8n WA
```

---

## 11. Aturan Bisnis Deterministik, Edge Case, & Error State

### 11.1 Rumus Deterministik (`apps/api/src/domain/`)
- **Wrapping paper (15% *waste buffer*, dibulatkan ke atas kelipatan `0,5 lembar`):**
  - Mini (`2–3` tangkai): `1.5 lembar` | Medium (`4–6` tangkai): `2.5 lembar` | Large (`>= 7` tangkai): `3.5 lembar`.
- **Pita (`ribbon`):** Mini `0.8 m` | Medium `1.2 m` | Large `1.8 m`.
- **Biaya Merangkai + Wrapping (`service_fee`):** `Rp20.000` (Mini), `Rp25.000` (Medium), `Rp30.000` (Large) → dipecah secara eksplisit menjadi **30% biaya bahan kemasan** (masuk HPP) dan **70% nilai jasa merangkai**.
- **Overhead Kemasan Tetap:** `Rp2.500 / order` (lem tembak, selotip, tusuk lidi, busa — masuk HPP).
- **Rumus Estimasi HPP & Laba:**
  - `estimated_hpp = sum(biaya_bahan_resep_bunga) + round(0.30 * service_fee) + 2500`
  - `estimated_profit = total_price - estimated_hpp`
  - `margin_pct = (estimated_profit / total_price) * 100`
- **Aturan `CUSTOM_ITEM`:** minimal `2` bunga/item (jika `< 2`, kembalikan warning + saran 1 *filler* termurah). Satuan *bundle* memakai `stems_per_pack` (mis. *Forget Me Not* = `4 stem/pack`, *Mini Daffodil* = `2 stem/pack`).

### 11.2 Edge Case & Error Handling
| Skenario | Perilaku yang Diharapkan | Pesan / UI |
|---|---|---|
| Input chat kosong / terlalu pendek (< 5 karakter) | Validasi Zod menolak sebelum memanggil Groq (`400`) | Pesan error inline di bawah kolom chat |
| Groq API timeout / `429` / JSON tidak valid | Retry 1x ke `GROQ_MODEL_FALLBACK`; bila masih gagal kembalikan `502` | Banner error lembut `#FFDCDC` + tombol **"Coba Lagi"** (tanpa crash) |
| Pesan bukan pesanan (sapaan/FAQ) | Tahap 1 berhenti tanpa membuat entri `orders` | Kartu info + draf balasan ramah siap salin |
| Item bunga di luar katalog (*non-catalog*) | Backend mengunci status approve (`409` bila dipaksa) | Kotak `#FFDCDC` wajib isi harga, modal, & menit kerja; tombol *Approve* terkunci |
| Stok bahan habis / kurang saat `Approve` (konkuren) | Transaksi Drizzle *rollback* penuh (`409`) | Alert merah lembut: stok berubah, muat ulang kartu |
| Double click tombol `Approve` / `Kirim` | Tombol *loading & disabled*; backend menolak status `!= PENDING_APPROVAL` | Cegah transaksi/pemotongan stok ganda |
| Upload ImageKit gagal | Fallback ke endpoint stream PDF langsung dari backend (`/orders/:id/invoice.pdf`) | Nota tetap bisa diunduh; catat log error |
| Pengiriman Email gagal / email kosong | Order **tetap `CONFIRMED`**; `email_status` = `FAILED` / `SKIPPED_NO_EMAIL` | Tombol **"Kirim Ulang Email"** + **"Salin Draf Balasan"** |
| Akses tanpa izin / beda `store_id` | Return `401` (tanpa sesi) atau `404` (ID milik toko lain) | Redirect ke `/login` atau tampil halaman tidak ditemukan |
| Data kosong (*empty state*) | Daftar tanpa crash | Ilustrasi ikon Lucide lembut + ajakan aksi pertama (mis. jalankan preset) |

---

## 12. Non-Functional Requirements

- **Performa:** Pemanfaatan `llama-3.1-8b-instant` pada Tahap 1 & 3 menjaga total latensi tetap responsif; *timeout* per panggilan Groq dibatasi (mis. `15s`) dengan *fallback model*.
- **Keamanan & Isolasi Multi-Tenant:** Semua query Turso pada rute terproteksi wajib menyertakan `eq(table.storeId, session.storeId)`. CORS Hono dibatasi hanya ke origin frontend yang dikonfigurasi di `.env`. Semua API key (`GROQ_API_KEY`, `TURSO_AUTH_TOKEN`, `IMAGEKIT_PRIVATE_KEY`, SMTP secret) hanya berada di server.
- **Keterawatan:** Pemisahan tegas antara `domain/` (fungsi murni deterministik yang mudah di-*unit test*), `agent/` (orkestrasi LLM), `services/` (transaksi & eksternal), dan `routes/` (HTTP controller).
- **Aksesibilitas & Responsivitas:** Mengikuti seluruh checklist pada [05-design.md](./05-design.md) (`WCAG AA ≥ 4.5:1`, `<MotionConfig reducedMotion="user">`, target sentuh `>= 44px`, uji di `375px`, `768px`, `1024px`, `1440px`).
- **Ketersediaan Demo:** Wajib tersedia minimal hingga **19 Januari 2027 pukul 23.59 WIB** dengan data sintetis 100%.

---

## 13. QA Test Scenarios (Verifikasi MVP)

### TS-01 — 1-Click Demo Login & Isolasi Multi-Store (Ref: FR-01)
- **Tipe:** Happy Path & Authorization
- **Aktor & Prasyarat:** Pengunjung belum login; database memiliki toko demo dan toko kedua (`Store B`).
- **Langkah Uji:**
  1. Buka `/login` → klik **1-Click Demo Login** → langsung masuk `/inbox` milik toko demo.
  2. Buka `Daftar Toko Baru` di tab *incognito* → daftarkan `Store B` → katalog & bahan baku awal otomatis terisi.
  3. Coba panggil `GET /api/orders/:orderIdMilikDemo` menggunakan token `Store B` → sistem mengembalikan `404`.
- **Hasil Akhir:** Kedua toko terisolasi penuh; Reset Demo hanya mengembalikan data toko demo.

### TS-02 — Pembuatan Bahan Pecahan & Stock Opname (Ref: FR-02)
- **Tipe:** Happy Path & Boundary
- **Aktor & Prasyarat:** Penjual aktif di `/inventory`.
- **Langkah Uji:**
  1. Edit stok `Wrapping Biru` menjadi `3.5` lembar → simpan → refresh halaman → nilai tetap `3.5`.
  2. Kurangi stok lewat tombol *quick opname* hingga `<= min_stock` → lencana peringatan `LOW_STOCK` tampil dengan ikon + teks.
- **Hasil Akhir:** Angka pecahan tersimpan akurat dan dipakai langsung oleh analisis agen berikutnya.

### TS-03 — Public Store Order Link (`/order/:storeSlug`) (Ref: FR-03)
- **Tipe:** Happy Path & Edge Case
- **Aktor & Prasyarat:** Pembeli (tanpa login).
- **Langkah Uji:**
  1. Buka `/order/toko-tidak-ada` → tampil halaman 404 ramah.
  2. Buka `/order/:slugDemo` → isi nama, email sintetis, tanggal besok, pesan buket → klik Kirim → tampil nomor referensi *Menunggu ditinjau penjual*.
  3. Login sebagai penjual di `/approvals` → pesanan muncul berstatus `PENDING_APPROVAL`; stok belum terpotong.
- **Hasil Akhir:** Pesanan publik mengalir otomatis ke dashboard tanpa *copy-paste* dan tanpa efek samping stok.

### TS-04 — Filter Sapaan / FAQ oleh Tahap 1 Triage (Ref: FR-04, FR-05)
- **Tipe:** Edge Case
- **Aktor & Prasyarat:** Penjual di `/inbox`.
- **Langkah Uji:**
  1. Tempel *"Halo kak, toko buka sampai jam berapa ya?"* → klik Proses.
- **Hasil Akhir:** *Live Agent Log* menampilkan tahap Triage `FAQ_GREETING`, draf balasan info tampil, dan **tidak ada** baris baru di tabel `orders`.

### TS-05 — Preset Custom Budget 80k & Kalkulasi Deterministik (Ref: FR-05, FR-06, FR-07, FR-08)
- **Tipe:** Happy Path
- **Aktor & Prasyarat:** Data demo segar di `/inbox`.
- **Langkah Uji:**
  1. Klik preset **Custom Budget 80k** → amati *Live Agent Reasoning Log* menampilkan tahap `Triage`, `Orchestrator Tools`, `Composer`, dan berhenti di `PENDING_APPROVAL`.
  2. Verifikasi di `/approvals`: total harga `<= Rp80.000`, `wrapping_paper` memakai kelipatan `0,5 lembar` (+ 15% buffer), HPP mencakup `30%` *service fee* + `Rp2.500` overhead, dan minimal `2` bunga.
- **Hasil Akhir:** Seluruh angka konsisten dengan rumus deterministik backend.

### TS-06 — Paket 50k Full Crochet Margin Tipis (Ref: FR-06)
- **Tipe:** Boundary / Business Rule
- **Aktor & Prasyarat:** Data demo segar di `/inbox`.
- **Langkah Uji:**
  1. Jalankan preset **Paket 50k Full Crochet**.
- **Hasil Akhir:** Kartu keputusan menampilkan peringatan warna `#FFF9D6` (margin di bawah `target_margin_pct`) disertai saran kompromi/penyesuaian harga.

### TS-07 — Aturan Minimal 2 Bunga & Satuan Bundle (Ref: FR-06)
- **Tipe:** Boundary / Business Rule
- **Aktor & Prasyarat:** Penjual di `/inbox`.
- **Langkah Uji:**
  1. Masukkan pesan *"Mau custom 1 tangkai Rose merah saja"*.
  2. Masukkan pesan *"Mau 1 pack Forget Me Not"*.
- **Hasil Akhir:** Kasus (1) memunculkan pelanggaran minimal 2 bunga + saran 1 *filler*; kasus (2) menghitung harga `1 pack = 4 stem` sesuai katalog (bukan `4x` harga pack).

### TS-08 — Non-Catalog Lock End-to-End (Ref: FR-09)
- **Tipe:** Error Handling & Happy Path
- **Aktor & Prasyarat:** Jalankan preset **Request Bunga Non-Katalog**.
- **Langkah Uji:**
  1. Buka `/approvals` → pastikan tombol **Approve** dalam kondisi *disabled* dengan kotak `#FFDCDC`.
  2. Uji paksa kirim `POST /api/orders/:id/approve` tanpa `nonCatalogPricing` → backend mengembalikan `409 Conflict`.
  3. Isi harga jual, estimasi modal, dan `craft_minutes` item non-katalog → tombol **Approve** aktif dengan transisi Motion halus.
- **Hasil Akhir:** Tidak ada pesanan non-katalog yang bisa disetujui tanpa penetapan harga penjual.

### TS-09 — Post-Approval Atomik, Double Submit, & Ledger (Ref: FR-10)
- **Tipe:** Happy Path & Edge Case
- **Aktor & Prasyarat:** 1 pesanan `PENDING_APPROVAL` valid di `/approvals`.
- **Langkah Uji:**
  1. Catat stok awal & total Omzet/HPP di `/ledger`.
  2. Klik **Approve** dua kali cepat → hanya 1 transaksi berhasil (`200`), panggilan kedua ditolak (`409`).
  3. Cek `/inventory`, `/ledger`, dan `production_slots` → stok berkurang tepat, `booked_bouquets` & `booked_minutes` bertambah, `REVENUE` & `COGS_HPP` masuk.
- **Hasil Akhir:** Konsistensi data 100% atomik tanpa duplikasi.

### TS-10 — Nota PDF (ImageKit) & Fallback Gagal Email (Ref: FR-11)
- **Tipe:** Happy Path & Error Handling
- **Aktor & Prasyarat:** Pesanan disetujui dengan email sintetis valid; lalu uji dengan kredensial email sengaja salah / kosong.
- **Langkah Uji:**
  1. Unduh Nota PDF dari `/approvals` dan `/ledger` → PDF terbaca jelas dan angka cocok.
  2. Pada kasus email gagal, pastikan pesanan **tetap `CONFIRMED`**, `email_status = FAILED`, dan tombol **Kirim Ulang Email** serta **Salin Draf** muncul.
- **Hasil Akhir:** Kegagalan layanan email tidak membatalkan transaksi pesanan.

### TS-11 — Pemicu Proaktif Draf Restock (HITL Gate ke-2) (Ref: FR-12)
- **Tipe:** Happy Path
- **Aktor & Prasyarat:** Bahan baku berada sedikit di atas `min_stock`.
- **Langkah Uji:**
  1. Setujui pesanan yang menurunkan `stock_qty <= min_stock`.
  2. Buka tab **Draf Restock AI** di `/inventory` → muncul 1 draf `PENDING_APPROVAL` (stok & pengeluaran belum berubah).
  3. Klik **Setujui Restock** → stok bertambah dan entri `RESTOCK_EXPENSE` tercatat di `/ledger`.
- **Hasil Akhir:** Alur proaktif berjalan utuh di bawah kendali persetujuan penjual.

### TS-12 — Groq API Error & Fallback Model (Ref: FR-05, NFR-03)
- **Tipe:** Error Handling
- **Aktor & Prasyarat:** Set `GROQ_MODEL_ORCHESTRATOR` ke model tidak valid / simulasi error.
- **Langkah Uji:**
  1. Kirim pesanan dari `/inbox` → sistem mencoba `GROQ_MODEL_FALLBACK` dan tetap mencatat log model yang berhasil.
  2. Jika semua model gagal → UI menampilkan pesan error ramah `#FFDCDC` dan tombol *Retry* (tanpa *blank screen*).
- **Hasil Akhir:** Aplikasi tetap stabil di kondisi kegagalan API eksternal.

---

## 14. Traceability Matrix

| PRD Req | Use Case | Flow / Activity | Endpoint Utama | Entitas DB |
|---|---|---|---|---|
| FR-01 | UC2, UC10 | User Flow 4.1 | `/auth/*`, `/demo/reset` | `stores`, `users` |
| FR-02 | UC3 | Use Case | `/materials`, `/catalog`, `/uploads/sign` | `materials`, `catalog_items` |
| FR-03 | UC1 | User Flow 4.1 | `/public/stores/:slug`, `/public/stores/:slug/orders` | `stores`, `orders`, `agent_runs` |
| FR-04 | UC4 | User Flow 4.2 | `/webhooks/chat-intake`, `/orders` | `orders`, `agent_runs` |
| FR-05 | UC5 | Activity 5 | `/webhooks/chat-intake` | `agent_runs` |
| FR-06 | UC5 | Activity 5 | `/webhooks/chat-intake` | `catalog_items`, `order_items`, `agent_runs` |
| FR-07 | UC5 | Activity 5 | `/webhooks/chat-intake` | `materials`, `production_slots` |
| FR-08 | UC5 | User Flow 4.2 | `/orders/:id` | `agent_runs` |
| FR-09 | UC6 | User Flow 4.2, State 8.1 | `/orders/:id/approve`, `/orders/:id/reject` | `orders`, `order_items` |
| FR-10 | UC7 | Sequence 6 | `/orders/:id/approve`, `/ledger/summary` | `orders`, `materials`, `production_slots`, `ledger_entries` |
| FR-11 | UC8 | Sequence 6 | `/orders/:id/invoice.pdf`, `/orders/:id/resend-email` | `orders` |
| FR-12 | UC9 | Sequence 6, State 8.2 | `/restock-drafts`, `/restock-drafts/:id/approve` | `restock_drafts`, `materials`, `ledger_entries` |

---

## 15. Open Questions, Risiko, & Asumsi

- **`[ASUMSI]` Auth *same-origin* di Vercel:** Menggunakan JWT (`Authorization: Bearer <token>` atau HttpOnly cookie) pada origin yang sama sehingga tidak terkendala *third-party cookie blocking* maupun konfigurasi CORS rumit.
- **`[ASUMSI]` Pembulatan stok `REAL` di Turso:** Seluruh operasi penambahan/pengurangan stok menggunakan fungsi pembulatan eksplisit (`Math.round(val * 100) / 100`) di `server/domain/inventoryWaste.ts` untuk mencegah *floating-point drift* SQLite.
- **`[RISIKO]` Verifikasi domain Resend:** Pada *free tier* Resend, alamat pengirim default (`onboarding@resend.dev`) hanya dapat mengirim email ke alamat pemilik akun Resend. Untuk mengirim Nota PDF ke alamat email pembeli/penguji mana pun, tim **wajib memverifikasi domain kustom** di dashboard Resend sebelum batas pengumpulan 6 Januari 2027 (selama belum diverifikasi, tombol unduh Nota PDF & salin draf balasan tetap berfungsi sebagai *fallback*).
- **`[RISIKO]` Batas durasi & *cold start* Vercel Functions:** Eksekusi 3 tahap Groq + generasi PDF + upload ImageKit + kirim Resend pada satu request `POST /api/orders/:id/approve` perlu dipantau agar tidak melampaui *timeout* fungsi serverless. Mitigasi: set timeout Groq ketat, jalankan upload ImageKit & kirim email dengan *try/catch* terisolasi, dan gunakan model cepat `llama-3.1-8b-instant` untuk tahap ringan.

---

## 16. Out of Scope (Later)

- Integrasi langsung *Instagram Messaging API* (Meta Developer *App Review*).
- Kewajiban *hosting* server `n8n` pada jalur utama aplikasi (hanya disiapkan opsional di folder `/workflows` jika seluruh *Must-Have* sudah stabil).
- Manajemen multi-karyawan/RBAC di dalam satu toko, *billing* SaaS, dan *payment gateway* otomatis.
- Aplikasi *native mobile* / *desktop* dan *dark mode*.

---

## 17. Changelog

| Versi | Tanggal | Perubahan | Alasan |
|---|---|---|---|
| 1.0 | 21 Des 2026 | Spesifikasi teknis awal (diagram UML/Mermaid, ERD 10 tabel, API contract, QA test scenarios). | Baseline spesifikasi teknis. |
| 1.1 | 21 Des 2026 | Menyatukan Vite FE + Hono BE dalam satu proyek Vercel (*single repo* `/api/index.ts`), mengunci **Resend** untuk email Nota PDF, dan mengesahkan dokumen (`Approved`). | Menyederhanakan *deployment*, menghilangkan ketergantungan server terpisah/CORS, dan mengunci penyedia email final. |
