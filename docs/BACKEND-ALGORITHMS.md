# Acuan Dasar Kompleksitas Algoritma & Guardrails (Antigravity Rules)

Gunakan tabel ini sebagai **kontrak wajib** setiap kali menulis, me-refactor, atau me-review kode pada proyek ini (Backend TypeScript/SQLite + AI Orchestrator + Frontend React.js).

## Legenda Variabel
- `n` = jumlah item dalam satu transaksi/list (`order_items`, list UI)
- `m` = jumlah bahan baku / entitas relasi (`materials`, lookup table)
- `b` = rata-rata jumlah bahan (BOM) per item
- `c` = jumlah item katalog aktif
- `R` = total baris (*rows*) pada tabel database
- `T` = jumlah *tool calls* / *external I/O* independen

---

## 1. Tabel Acuan Kompleksitas Wajib

| Layer | Operasi / Kasus Penggunaan | Target Waktu | Target Ruang | Pola & Struktur Data Wajib | Anti-Pattern (DILARANG) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Domain / JS** | Lookup relasi antar 2 array (misal: `items` vs `pricing`/`materials`) | `O(n + m)` | `O(m)` | Bangun `new Map()` atau `new Set()` sekali di luar loop, lalu `.get()` / `.has()` (`O(1)`) | Memanggil `.find()`, `.some()`, atau `.includes()` di dalam `.map()` / `.filter()` / `for` (`O(n * m)`) |
| **Domain / JS** | Agregasi kuantitas (misal: hitung total kebutuhan BOM bahan) | `O(n * b)` | `O(m)` | Akumulasi ke `Map<id, totalQty>` dalam 1 pass | Nested loop pencarian ulang atau mutasi stok per item sebelum agregasi |
| **Domain / JS** | Cari 1 nilai ekstrem (termurah / termahal / terbaru) | `O(c)` | `O(1)` | Single linear scan via `.reduce()` atau `for` loop | `[...arr].sort(...)[0]` (`O(c log c)` + alokasi salinan array) |
| **Domain / JS** | Pengurutan koleksi penuh (ranking / komposisi budget) | `O(c log c)` | `O(c)` | Sort 1 kali dengan komparator deterministik (tie-breaker eksplisit) | Sort berulang kali di dalam loop atau pada array yang sama |
| **Domain / JS** | Perhitungan finansial (Rupiah, subtotal, margin) | `O(1)` / `O(n)` | `O(1)` | Aritmatika `INTEGER` (Rupiah bulat); `round2` hanya untuk dimensi fisik (`REAL`) | Pembulatan *floating-point* berantai pada nominal uang |
| **Database** | Query multi-tenant (`orders`, `catalog`, `slots`) | `O(log R)` | `O(limit)` | Wajib filter `store_id = ?` di prefix kondisi agar memakai composite B-Tree index | Query tanpa `store_id` atau `LIKE '%kata%'` pada tabel besar (Full Table Scan `O(R)`) |
| **Database** | Fetch / Insert banyak entitas (BOM, seeding, order items) | `1 RTT` (`O(n log R)`) | `O(n)` | Single batch query (`WHERE id IN (...)` atau multi-row `INSERT`) | **N+1 Query:** `await db.select()` / `db.insert()` di dalam `for` / `Promise.all(items.map(...))` |
| **Database** | Pagination daftar panjang (riwayat order / log) | `O(log R + limit)` | `O(limit)` | Cursor-based pagination (`WHERE id < lastId ORDER BY id DESC LIMIT 20`) | `OFFSET` besar (semakin dalam halaman, DB tetap memindai `O(offset + limit)`) |
| **Database** | Mutasi stok / slot / approval (Concurrency) | `O(log R)` | `O(1)` | Transaksi `BEGIN IMMEDIATE` + *guarded atomic update* (`WHERE id = ? AND status = 'PENDING'`) + cek `rowsAffected === 1` | Pola `SELECT` → cek di JS → `UPDATE` (rentan *race condition* / *double-approve*) |
| **I/O & Agent** | Eksekusi multi *external services* / *read-only tool calls* | `O(max(RTT))` | `O(T)` | Paralel via `Promise.all()` atau `Promise.allSettled()`; non-critical task via `waitUntil()` | `for...of await` berurutan (`O(sum(RTT))`) atau menahan HTTP response menunggu email/upload |
| **I/O & Agent** | Loop iteratif AI Orchestrator | `O(I * T)` | `O(I * T)` | Hard cap iterasi (`MAX_TOOL_ITERATIONS <= 4`) + preload konteks minimal (hanya kolom esensial) | Loop `while (hasToolCall)` tanpa batas atas atau mengirim seluruh kolom mentah DB ke prompt |
| **Auth / Crypto** | Hashing password & verifikasi secret | `O(2^W)` / `O(k)` | `O(1)` / `O(k)` | `await bcrypt.hash/compare` (async) & `crypto.timingSafeEqual` untuk token/webhook | `bcrypt.hashSync` / `compareSync` (memblokir *event loop*) atau perbandingan `===` pada secret |
| **React UI** | Filter / pencarian list lokal (`< 1.000` item) | `O(n)` | `O(n)` | Bungkus hasil filter dengan `useMemo`; lookup relasi UI pakai `Map` yang di-memoize | Filter langsung di body render tanpa `useMemo` atau menarik `> 1.000` baris ke client |
| **React UI** | Search bar terhubung ke API / DB | `1 RTT / jeda` | `O(limit)` | Debounce `300-500ms` + `AbortController` untuk membatalkan request sebelumnya | Tembak API pada setiap `onChange` (setiap huruf) tanpa pembatalan *race condition* |

---

## 2. Hard Gate Verifikasi Agent (Wajib Cek Sebelum Selesai)

Sebelum menyelesaikan implementasi atau refactor, verifikasi 5 poin ini:
1. **Zero Nested Lookup:** Tidak ada `.find()` / `.includes()` di dalam loop koleksi lain—ganti dengan `Map`/`Set`.
2. **Zero N+1 & Zero I/O in Transaction:** Tidak ada query DB di dalam loop, dan tidak ada panggilan HTTP/LLM/PDF di dalam blok `db.transaction()`.
3. **Parallel by Default untuk I/O Independen:** Jika dua operasi async tidak saling bergantung output-nya, wajib gunakan `Promise.all` / `Promise.allSettled`.
4. **Indexed & Tenant-Scoped:** Setiap query DB menyertakan `store_id` dan cocok dengan indeks yang ada di `schema.sql`.
5. **No Premature Micro-Optimization:** Prioritaskan pengurangan **network RTT** dan **DB lock contention** terlebih dahulu sebelum mengoptimasi operasi CPU pada array berukuran kecil (`< 100` elemen).
