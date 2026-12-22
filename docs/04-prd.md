# Product Requirements Document (PRD) — Arumpuspa

> **Tagline Resmi:** *Harumnya Bunga, Hangatnya Cerita.*

**Versi:** 1.2 | **Tanggal:** 2026-12-23 | **Status:** Approved | **Penulis:** Tim Produk (pembaruan v1.2: Hakim) | **Referensi:** [project-context.md](./project-context.md), [01-discovery.md](./01-discovery.md), [03-scope.md](./03-scope.md)

---

## TL;DR

Pelaku usaha mikro buket bunga dan *custom gift* berbasis media sosial kesulitan memproses pesan pesanan *custom* yang tidak terstruktur sambil memvalidasi stok bahan terbatas, menghitung HPP/margin, dan menjaga kapasitas produksi harian secara manual. **Arumpuspa** adalah aplikasi web B2B *multi-store* berbasis *Agentic AI* dengan kendali manusia (*Human-in-the-Loop*) yang menerima pesanan lewat tautan bio toko (`/order/[storeSlug]`), *paste* DM/WA, simulator, maupun webhook; menjalankan orkestrasi agen *multi-model* 3 tahap dan komputasi bisnis deterministik; lalu berhenti pada gerbang persetujuan penjual sebelum mengunci pesanan, memotong stok, mencatat pembukuan, dan mengirim Nota/Bukti Pengambilan PDF via email. Target utama rilis MVP ini adalah memangkas waktu proses 1 pesanan menjadi di bawah 60 detik dengan akurasi hitung 100% deterministik dan 0 aksi permanen tanpa persetujuan penjual. Keputusan yang dibutuhkan: meninjau dan menyetujui daftar persyaratan fungsional dan kriteria penerimaan sebelum masuk ke perancangan desain dan spesifikasi teknis.

---

## 1. Problem Statement & JTBD Context

Pelaku usaha mikro buket bunga buatan (*crochet*, *pipewire*, *artificial*) dan *custom gift* yang beroperasi secara mandiri (*one-man show*) menerima pesanan melalui pesan bebas di DM Instagram dan WhatsApp. Satu pesan sering mencampur mode pesanan, warna *wrapping*, jenis bunga (termasuk permintaan di luar katalog), *budget*, kartu ucapan, dan jadwal pengambilan.

**Bukti dan Konteks Aktual:**
- Wawancara primer dengan **Responden P1** (penjual buket bunga aktif selama ~3 bulan via Instagram, `n = 1`, data dianonimkan) mengonfirmasi bahwa:
  - Pesanan diterima langsung melalui **DM Instagram**.
  - **Stok bahan baku terbatas**, dan **permintaan bunga di luar katalog (*non-catalog*) sering terjadi**.
  - Biaya merangkai (rentang Rp20.000–Rp30.000) terdiri atas **30% bahan kemasan dan 70% jasa merangkai**.
  - Penjual terpaksa menyamakan harga paket dan satuan demi menyederhanakan perhitungan manual (*workaround*).
- **`[ASUMSI]`** Kejadian kerugian akibat salah hitung margin, bentrok kapasitas di hari sibuk, dan absennya pencatatan nota/pembukuan resmi belum diukur secara kuantitatif pada sampel yang lebih luas (`n >= 3`).

```text
Core Job (Job Story):
When calon pembeli mengirim pesan pesanan buket custom (paket, pilih satuan, atau sesuai budget)
melalui DM Instagram, WhatsApp, atau tautan pemesanan toko,
I want to segera memastikan ketersediaan bahan, menghitung modal (HPP) dan harga jual aman,
mengecek kelonggaran slot pengerjaan, serta menerbitkan nota dan pembukuan rapi,
So I can membalas pembeli dengan cepat tanpa takut rugi margin, kehabisan stok, atau overbooking.
```

---

## 2. Goals

- **Mempercepat pemrosesan pesanan *custom*:** Mengubah alur dari pesan bebas masuk → pengecekan katalog/stok/slot → rancangan penawaran siap tinjau menjadi **di bawah 60 detik** untuk 1 pesanan (dibandingkan proses manual ~10–15 menit `[ASUMSI]`).
- **Menjamin akurasi finansial dan stok 100% deterministik:** Memastikan seluruh perhitungan harga, *bundle* tangkai, pemotongan bahan pecahan + *waste buffer* 15%, HPP (termasuk pemisahan 30% bahan / 70% jasa), dan pembukuan dihitung oleh logika backend, bukan tebakan teks model AI.
- **Menegakkan kendali penuh penjual (*Human-in-the-Loop*):** Memastikan **0 pesanan terkunci, 0 stok terpotong, 0 catatan pembukuan terbentuk, dan 0 nota terkirim** sebelum penjual menekan persetujuan eksplisit.
- **Mendukung pemakaian B2B lintas toko tanpa *cold start*:** Memungkinkan pelaku usaha *custom gift* lain mendaftar dan langsung memiliki katalog/bahan awal yang terisolasi per toko, sekaligus menyediakan akses demo 1 klik tanpa hambatan.
- **Membuktikan kolaborasi *Human-AI* ujung-ke-ujung yang dapat diuji:** Menampilkan eksekusi agen *multi-model* adaptif (termasuk substitusi stok dan *draft restock* proaktif) beserta aksi eksternal nyata berupa pengiriman Nota/Bukti Pengambilan PDF melalui email.

---

## 3. Target Users & Value Proposition

### Pengguna Utama — Pemilik Usaha Mikro Buket & Custom Gift (*One-Man Show*)
- **Description:** Pelaku usaha mikro atau mahasiswa yang merangkai dan menjual buket bunga buatan/*custom gift* secara mandiri melalui Instagram/WhatsApp.
- **Need:** Mengolah pesan pesanan yang berantakan dengan cepat, memastikan harga/HPP tetap untung, memantau bahan terbatas (termasuk sisa potongan kertas *wrapping*), menghindari bentrok jadwal pengerjaan, dan menghasilkan nota/pembukuan otomatis.
- **Context:** Mengelola toko sendirian sambil beraktivitas lain (kuliah/produksi); sering membuka aplikasi melalui browser ponsel maupun laptop.

### Pengguna Pendukung — Pembeli Buket & Evaluator/Penguji Demo
- **Pembeli:** Membuka tautan pemesanan toko (`/order/[storeSlug]`) dari bio Instagram untuk menulis pesanan bebas dan menerima Nota/Bukti Pengambilan PDF melalui email setelah pesanan disetujui.
- **Penguji/Evaluator Demo:** Mengakses aplikasi via *1-Click Demo Login*, menjalankan skenario *preset simulator*, meninjau jejak *tool calling* agen, menguji *HITL Approval Gate*, dan mengunduh/menerima nota bukti.

### Value Proposition Bridge (6-Part JTBD)
- **Who:** Pemilik usaha mikro buket bunga/*custom gift* berbasis Instagram/WhatsApp (*one-man show*).
- **Why:** Ingin merespons dan memvalidasi pesanan *custom* secara akurat tanpa takut rugi margin, kehabisan stok terbatas, atau *overbooking* jadwal.
- **What Before:** Membaca chat manual, menghitung harga di kalkulator/kepala, menyamakan harga paket dan satuan agar simpel, mengecek stok fisik manual, dan tidak memiliki nota/pembukuan terpadu.
- **How:** Tautan order bio & *intake* chat → agen AI *multi-model* memanggil *tools* katalog/stok/HPP/slot secara adaptif → penjual memvalidasi di *Approval Gate* → transaksi DB atomik, Nota PDF + email otomatis, dan *draft restock* proaktif (FR-01 s.d. FR-14).
- **What After:** Keputusan pesanan < 60 detik, akurasi HPP & stok deterministik, pembukuan laba-rugi otomatis, dan nota profesional yang siap diterima pembeli.
- **Alternatives:** Kalkulator/Notes/Excel manual (lambat & rawan salah), POS kasir ritel umum (tidak mendukung *custom budget*, *bundle* tangkai, dan *waste buffer*), atau chatbot AI umum (tidak terhubung ke DB stok/slot dan rawan halusinasi angka).

---

## 4. User Stories

- **US-01 (Multi-Store & Demo Access):** As a penguji demo, I want to masuk ke toko demo berdata sintetis hanya dengan satu klik so that I can langsung menguji seluruh alur tanpa registrasi rumit.
- **US-02 (B2B Onboarding):** As a pemilik toko bunga lain, I want to mendaftarkan toko baru dan otomatis mendapatkan template katalog serta bahan baku awal so that I can langsung memakai aplikasi tanpa mengisi semua data dari nol.
- **US-03 (Public Store Order Link):** As a pembeli dari Instagram, I want to mengirim permintaan buket dengan bahasa bebas beserta nama, email, dan waktu pengambilan melalui tautan toko so that pesanan saya segera diproses tanpa harus menunggu admin menyalin chat.
- **US-04 (Chat Intake & Simulator):** As a penjual (atau penguji), I want to menempel pesan chat DM/WA atau memilih 3 skenario *preset simulator* so that pesanan dari chat mana pun dapat langsung dianalisis oleh agen AI.
- **US-05 (Adaptive Multi-Model Agent & Traceability):** As a penjual, I want to melihat langkah kerja, model yang digunakan, dan hasil pengecekan agen AI secara transparan so that I can memahami alasan di balik rekomendasi harga, racikan bunga, maupun substitusi bahan.
- **US-06 (3 Order Modes & Business Rules):** As a penjual, I want to sistem secara otomatis memvalidasi aturan paket jadi, minimal 2 bunga, satuan *bundle*, komposisi *custom budget*, serta permintaan bunga di luar katalog so that tidak ada aturan bisnis yang terlewat saat ramai.
- **US-07 (Deterministic Stock & Slot Check):** As a penjual, I want to sistem menghitung kebutuhan bahan pecahan (termasuk 15% *waste buffer* kertas *wrapping*), HPP, margin, dan sisa kapasitas menit kerja harian secara pasti so that I do not menerima pesanan yang merugikan atau melebihi kapasitas.
- **US-08 (HITL Approval Gate & Non-Catalog Lock):** As a penjual, I want to meninjau, mengubah harga/komposisi/balasan, menyetujui, atau menolak rancangan pesanan sebelum dieksekusi permanen so that kendali finansial dan kapasitas tetap berada di tangan saya.
- **US-09 (Atomic Execution & Ledger):** As a penjual, I want to sistem langsung memotong stok, mengunci slot pengerjaan, dan mencatat omzet serta HPP ke pembukuan ketika saya menyetujui pesanan so that laporan laba bersih dan sisa stok selalu akurat.
- **US-10 (Nota PDF & Email Receipt):** As a penjual, I want to sistem menerbitkan Nota/Bukti Pengambilan Bunga PDF dan mengirimkannya otomatis ke email pembeli (dengan opsi unduh & salin balasan DM/WA) so that pembeli memiliki bukti resmi pengambilan yang profesional.
- **US-11 (Proactive Restock Gate):** As a penjual, I want to agen otomatis menyusun draf daftar belanja *restock* saat stok menipis di bawah batas minimum dan meminta persetujuan saya sebelum mencatatnya sebagai pengeluaran so that saya tidak kehabisan bahan saat pesanan berikutnya masuk.

---

## 5. Functional Requirements

### FR-01 — Autentikasi Ringan & Isolasi Multi-Store (B2B)
**Requirement:**
- Sistem MUST mendukung pemisahan data antar toko melalui identitas toko unik (`store_id`) sehingga stok bahan, katalog, pesanan, kapasitas produksi, pembukuan, dan log agen milik satu toko tidak dapat diakses atau diubah oleh toko lain.
- Sistem MUST menyediakan tombol **1-Click Demo Login** pada halaman masuk yang langsung mengautentikasi pengguna ke toko demo berisi data sintetis siap uji.
- Sistem MUST menyediakan alur **Daftar Toko Baru** (nama toko, slug URL unik, nama/email pemilik, kata sandi) yang secara otomatis membuat template awal bahan baku, katalog buket, dan slot kapasitas harian default agar toko baru tidak mengalami halaman kosong (*cold start*).
- Sistem MUST menyediakan tombol **Reset Data Demo** (khusus toko demo) agar penguji dapat mengembalikan stok, slot, dan daftar pesanan ke kondisi awal secara instan.

**Acceptance Criteria:**
- Registrasi toko baru menghasilkan minimal 1 set katalog (3 mode order) dan bahan baku standar yang terisolasi pada `store_id` baru.
- Akun toko A tidak dapat membaca atau memodifikasi ID pesanan/stok milik toko B.
- Reset Data Demo mengembalikan seluruh stok, slot, dan ledger toko demo dalam satu aksi tanpa memengaruhi toko lain.

**Related User Story:** US-01, US-02

---

### FR-02 — Manajemen Stok Bahan Baku & Katalog Produk
**Requirement:**
- Sistem MUST menyediakan antarmuka pengelolaan stok bahan baku dengan kategori (`WRAPPING`, `RIBBON`, `PIPEWIRE`, `YARN`, `ARTIFICIAL`, `ACCESSORY`), warna, satuan (`lembar` desimal presisi `0,5`, `meter` desimal, `batang`, `gram`, `pcs`), kuantitas stok, batas minimum (`min_stock`), dan harga modal per satuan (`unit_cost`).
- Sistem MUST mendukung fitur penyesuaian stok cepat (*quick stock opname*) per bahan baku.
- Sistem MUST menampilkan katalog produk toko berisi tipe (`PACKAGE`, `CENTERPIECE`, `FILLER`), jenis kerajinan (`CROCHET`, `PIPEWIRE`, `ARTIFICIAL`), harga jual, jumlah tangkai per pak (`stems_per_pack`, misalnya `1` untuk tangkai tunggal, `4` untuk *Forget Me Not*, `2` untuk *Mini Daffodil*), estimasi waktu pembuatan (`craft_minutes`), serta resep kebutuhan bahan baku (*Bill of Materials* / BOM).

**Acceptance Criteria:**
- Stok kertas *wrapping* menerima dan menyimpan angka desimal kelipatan `0,5` (contoh: `3,5 lembar`).
- Perubahan stok atau `unit_cost` langsung memengaruhi hasil evaluasi agen AI untuk pesanan berikutnya.

**Related User Story:** US-02, US-07, US-11

---

### FR-03 — Public Store Order Link (`/order/[storeSlug]`)
**Requirement:**
- Sistem MUST menyediakan halaman pemesanan publik tanpa login untuk setiap toko yang diakses melalui URL unik `/order/[storeSlug]`.
- Halaman MUST menampilkan nama toko, ringkasan katalog/paket acuan (untuk membantu pembeli menyebutkan pesanan), dan formulir berisi: nama pembeli, alamat email pembeli (opsional namun dianjurkan untuk menerima Nota PDF), nomor kontak/akun DM (opsional), pilihan tanggal & jam pengambilan, serta kolom pesan pesanan bebas.
- Pengiriman formulir MUST langsung meneruskan pesanan ke alur analisis agen AI toko terkait dan menampilkan nomor referensi pengajuan dengan status *"Sedang ditinjau penjual"* (bukan langsung terkonfirmasi).

**Acceptance Criteria:**
- Membuka `/order/[slug-tidak-valid]` menampilkan halaman informasi tidak ditemukan yang ramah.
- Pesanan dari halaman publik muncul di `/inbox` dan `/approvals` milik toko bersangkutan dengan status `PENDING_APPROVAL` tanpa *copy-paste* penjual.
- Pesanan publik tidak memotong stok atau mengirim nota sebelum penjual menyetujui.

**Related User Story:** US-03

---

### FR-04 — Inbox Chat Intake, Preset Simulator, & Webhook Standar
**Requirement:**
- Sistem MUST menyediakan halaman `/inbox` di mana penjual dapat menempel (*paste*) teks chat pesanan bebas dari DM Instagram/WhatsApp beserta identitas singkat pembeli (opsional: nama, email, kontak).
- Sistem MUST menyediakan **3 skenario preset simulator siap klik** untuk pengujian mandiri:
  1. **Custom Budget 80k** (mis. 3 bunga biru + kartu ucapan + tanggal ambil besok).
  2. **Paket 50k Full Crochet** (margin tipis/peringatan profit di bawah target margin toko).
  3. **Request Bunga Non-Katalog** (mengandung bunga di luar katalog yang memicu penguncian persetujuan).
- Sistem MUST menyediakan endpoint webhook terstandar (`POST /api/webhooks/chat-intake`) untuk menerima pesan pesanan dari integrasi eksternal (termasuk konektor opsional WhatsApp).

**Acceptance Criteria:**
- Memilih salah satu preset atau menempel pesan bebas lalu menekan proses langsung menjalankan agen AI dan mencatat log pada riwayat eksekusi.
- Payload webhook yang valid menghasilkan status `201` dengan `order_id`, ringkasan kalkulasi, dan status `PENDING_APPROVAL`.

**Related User Story:** US-04

---

### FR-05 — Orkestrasi AI Agent Multi-Model 3 Tahap (*Pure Code*)
**Requirement:**
- Sistem MUST memproses setiap pesan masuk melalui alur orkestrasi *multi-model* 3 tahap di backend (menggunakan konfigurasi API terpusat dengan dukungan *fallback model* otomatis jika model utama gagal atau terkena *rate limit*):
  1. **Tahap 1 — Fast Triage (Model Ringan):** Mengklasifikasikan apakah pesan berupa sapaan/FAQ umum atau permintaan pesanan buket (`ORDER_REQUEST`), lengkap dengan tingkat keyakinan (*confidence*).
  2. **Tahap 2 — Reasoning & Adaptive Tool-Calling Orchestrator (Model Penalaran):** Mengekstrak struktur pesanan dan memanggil *tools* backend secara adaptif sesuai mode pesanan dan kondisi stok (termasuk mencari substitusi bahan sewarna/sejenis jika stok kurang atau habis).
  3. **Tahap 3 — Reply & Restock Composer (Model Ringan):** Menyusun draf balasan DM/WA yang ramah dalam Bahasa Indonesia sesuai hasil validasi backend dan ringkasan draf belanja *restock* bila diperlukan.
- Sistem MUST menyimpan seluruh jejak eksekusi ke log agen (`agent_runs`), mencakup tahap model, nama model yang digunakan, durasi eksekusi (ms), nama *tool*, input/output ringkas, peringatan (*warnings*), dan status akhir.
- Pesan yang diklasifikasikan sebagai sapaan/FAQ umum MUST dijawab dengan draf respons informasi tanpa membuat transaksi pesanan palsu atau memotong stok.

**Acceptance Criteria:**
- Saat stok bahan utama yang diminta pembeli bernilai kurang, agen secara otomatis memanggil pencarian substitusi dan mencantumkan opsi pengganti pada hasil analisis.
- Jika model utama mengalami gangguan/timeout, sistem otomatis mencoba *fallback model* dan tetap mencatat model yang berhasil pada log.

**Related User Story:** US-05

---

### FR-06 — Validasi 3 Mode Order & Aturan Katalog
**Requirement:**
- Sistem MUST mengenali dan memvalidasi 3 mode pemesanan:
  1. **`PACKAGE` (Paket Jadi):** Memeriksa apakah kombinasi jenis bunga yang diminta dalam paket (mis. *full crochet*) masih menjaga margin keuntungan di atas `target_margin_pct` toko. Jika di bawah batas, agen MUST menghasilkan peringatan margin tipis beserta rekomendasi kompromi/penyesuaian harga.
  2. **`CUSTOM_ITEM` (Pilih Item Sendiri):** Memastikan jumlah minimal **2 bunga/item** (jika `< 2`, tandai pelanggaran dan sarankan penambahan 1 *filler* termurah), menghitung satuan *bundle* secara akurat (`stems_per_pack`), serta menambahkan biaya jasa merangkai + *wrapping* dinamis (`Rp20.000 – Rp30.000`) dan kartu ucapan gratis (`Rp0`).
  3. **`CUSTOM_BUDGET` (Sesuai Budget Pembeli):** Menyisihkan estimasi biaya jasa & *wrapping* (`Rp20.000 – Rp30.000`), lalu meracik kombinasi bunga + *filler* yang *ready stock*, memenuhi syarat warna/jumlah wajib pembeli, mematuhi aturan minimal 2 bunga dan satuan *bundle*, serta menjaga HPP bahan mentah tidak melampaui batas margin target penjual.
- Sistem MUST mendeteksi permintaan item di luar katalog (*non-catalog item*), menandainya dengan `is_non_catalog = true`, dan meneruskan status kunci ke gerbang persetujuan.

**Acceptance Criteria:**
- Pesanan `CUSTOM_ITEM` dengan 1 tangkai saja menghasilkan peringatan pelanggaran aturan minimal 2 bunga + saran 1 *filler*.
- Pesanan `Forget Me Not` dihitung sesuai satuan *bundle* (`4 stem/pack`), bukan 4 kali harga *pack*.
- Pesanan `CUSTOM_BUDGET` Rp80.000 menghasilkan komposisi *ready stock* dengan total harga `<= Rp80.000` dan rincian HPP serta margin yang valid.

**Related User Story:** US-06

---

### FR-07 — Komputasi Stok Pecahan, Waste Buffer, HPP, & Kapasitas Slot (Deterministik)
**Requirement:**
- Seluruh perhitungan stok, biaya, HPP, laba, dan kapasitas MUST dijalankan oleh kode backend deterministik (dilarang menggunakan hasil hitungan bebas LLM).
- Sistem MUST menerapkan aturan pemakaian bahan *wrapping* berdasarkan ukuran buket ditambah **15% *waste buffer*** yang dibulatkan ke kelipatan `0,5 lembar` ke atas: Mini (2–3 tangkai) = `1,5 lembar`, Medium (4–6 tangkai) = `2,5 lembar`, Large (≥7 tangkai) = `3,5 lembar`.
- Sistem MUST menerapkan pemakaian pita (*ribbon*) sesuai ukuran: Mini `0,8 m`, Medium `1,2 m`, Large `1,8 m`.
- Jika sisa stok bahan setelah proyeksi pemotongan `<= min_stock`, sistem MUST menghasilkan peringatan `LOW_STOCK_SCRAP_CHECK` agar penjual memeriksa fisik kertas/bahan sebelum menyetujui.
- Sistem MUST memisahkan biaya merangkai (`Rp20.000 – Rp30.000`) menjadi **30% komponen biaya bahan kemasan** dan **70% nilai jasa merangkai**, ditambah biaya *overhead* tetap kemasan (`Rp2.500/order`) dalam rumus HPP dan estimasi laba bersih.
- Sistem MUST menghitung total `craft_minutes` pesanan dan memeriksa ketersediaan kuota buket (`max_bouquets`) serta menit kerja (`max_craft_minutes`) pada tabel `production_slots` di tanggal pengambilan.

**Acceptance Criteria:**
- Tidak ada angka harga/HPP di UI atau Nota PDF yang berbeda dengan hasil perhitungan deterministik backend.
- Jika slot tanggal pengambilan penuh atau menit kerja tidak mencukupi, sistem memunculkan peringatan kapasitas berisiko (*HIGH severity*) pada *Decision Card*.

**Related User Story:** US-07

---

### FR-08 — Live Agent Reasoning Log UI
**Requirement:**
- Antarmuka `/inbox` (dan tautan detail dari `/approvals`) MUST menampilkan panel visual **Live Agent Reasoning Log** yang memperlihatkan urutan tahap model (*Triage → Reasoning/Tool Calling → Reply Composer*), nama model, durasi (ms), status tiap langkah (`RUNNING`, `DONE`, `WARNING`, `LOCKED`), serta ringkasan input/output setiap *tool* yang dipanggil.

**Acceptance Criteria:**
- Setiap kali pengguna menjalankan preset atau mengirim pesan baru, panel menampilkan minimal 1 panggilan *Triage*, daftar *tools* aktual yang dieksekusi, dan titik berhenti eksplisit di `PENDING_APPROVAL`.

**Related User Story:** US-05

---

### FR-09 — Human-in-the-Loop (HITL) Decision Gate (`/approvals`)
**Requirement:**
- Setiap pesanan hasil analisis agen MUST berhenti pada status `PENDING_APPROVAL` dan tampil sebagai **Decision Card** pada halaman `/approvals`.
- *Decision Card* MUST memuat: pesan asli pembeli, perbandingan permintaan vs racikan AI, rincian item & bahan yang terpakai, **HPP vs Harga Jual vs Laba Bersih (Rp & %)**, status slot tanggal pengambilan, daftar peringatan (*warnings* margin tipis, *scrap check*, substitusi bahan, slot penuh), editor draf balasan chat, serta kolom email pembeli (dapat diisi/diperbaiki penjual sebelum *Approve*).
- **Non-Catalog Lock:** Jika terdapat `>= 1` item dengan `is_non_catalog = true`, tombol **Approve** dan **Edit & Approve** MUST dinonaktifkan (terkunci) sampai penjual mengisi harga jual, estimasi modal/HPP, dan estimasi menit pembuatan (`craft_minutes`) untuk seluruh item non-katalog tersebut.
- Penjual MUST dapat memilih: **Approve**, **Edit & Approve** (ubah harga jasa, harga total, item komposisi, status bayar `UNPAID`/`DP`/`PAID`, atau draf balasan), atau **Reject** (dengan alasan penolakan).

**Acceptance Criteria:**
- Saat pesanan non-katalog dibuka, tombol *Approve* tidak dapat diklik dan menampilkan pesan alasan penguncian.
- Memilih **Reject** mengubah status pesanan menjadi `REJECTED`, TIDAK memotong stok, TIDAK mengunci slot, dan TIDAK mencatat entri pada pembukuan.

**Related User Story:** US-08

---

### FR-10 — Eksekusi Transaksi Atomik & Pembukuan Otomatis (`/ledger`)
**Requirement:**
- Ketika penjual menekan **Approve** atau **Edit & Approve**, backend MUST menjalankan satu transaksi database atomik (*all-or-nothing*) yang melakukan:
  1. Memperbarui status pesanan menjadi `CONFIRMED` dan menyimpan keputusan final.
  2. Memotong kuantitas `materials.stock_qty` sesuai komposisi final.
  3. Menambah `booked_bouquets` dan `booked_minutes` pada `production_slots` tanggal pengambilan.
  4. Mencatat entri `REVENUE` (total harga jual) dan `COGS_HPP` (total HPP final) ke tabel `ledger_entries`.
- Halaman `/ledger` MUST menampilkan ringkasan **Total Omzet**, **Total HPP**, **Total Pengeluaran Restock**, **Laba Bersih**, daftar transaksi, status pembayaran (`UNPAID`/`DP`/`PAID`), serta daftar kapasitas slot harian.
- Jika salah satu langkah gagal (misal stok tiba-tiba tidak cukup akibat transaksi konkuren), seluruh transaksi MUST di-*rollback* dan menampilkan pesan kesalahan yang jelas tanpa data menggantung.

**Acceptance Criteria:**
- Jika penulisan ke `ledger_entries` gagal, stok bahan dan status pesanan tetap tidak berubah (*rollback* penuh).
- Seluruh angka pada ringkasan `/ledger` langsung bertambah sesuai pesanan yang baru disetujui.

**Related User Story:** US-09

---

### FR-11 — Nota / Bukti Pengambilan Bunga PDF & Pengiriman Email Otomatis
**Requirement:**
- Setelah pesanan berstatus `CONFIRMED`, sistem MUST menghasilkan **Nota / Bukti Pengambilan Bunga PDF** yang memuat: nama toko, kode pesanan unik, tanggal/jam pengambilan, nama pembeli, rincian item & kartu ucapan, total harga, status pembayaran (`UNPAID`/`DP`/`PAID`), serta catatan pengambilan.
- Sistem MUST menyediakan tombol unduh Nota PDF langsung dari halaman `/approvals` dan `/ledger`.
- Jika alamat email pembeli tersedia, sistem MUST secara otomatis memanggil layanan pengiriman email eksternal untuk mengirim ringkasan pesanan beserta tautan atau lampiran **Nota PDF** sebagai bukti pengambilan bunga, serta mencatat status pengiriman (`SENT` / `FAILED` / `SKIPPED_NO_EMAIL`) pada pesanan.
- Jika email pembeli kosong atau pengiriman email gagal, pesanan tetap berstatus `CONFIRMED`, dan sistem MUST menyediakan opsi **kirim ulang email** serta **salin draf balasan DM/WA** agar alur kerja penjual tidak terhenti.

**Acceptance Criteria:**
- Nota PDF dapat diunduh dan terbaca jelas dengan data yang identik dengan pesanan terkonfirmasi.
- Jika pengiriman email gagal akibat gangguan layanan eksternal, status pesanan tidak di-*rollback* dan UI menampilkan indikator kegagalan disertai tombol *Retry* & *Salin Draf*.

**Related User Story:** US-10

---

### FR-12 — Pemicu Proaktif Draf Belanja Restock (HITL Gate ke-2)
**Requirement:**
- Segera setelah transaksi persetujuan pesanan memotong stok, sistem MUST memeriksa seluruh bahan yang dipakai apakah `stock_qty <= min_stock`.
- Jika ada bahan di bawah batas minimum, agen AI MUST secara otomatis membuat **Draf Rencana Restock** dengan status `PENDING_APPROVAL` pada tab **Draf Restock** di `/inventory`, berisi daftar bahan menipis, rekomendasi jumlah beli, estimasi biaya belanja (`qty * unit_cost`), serta ringkasan alasan singkat.
- Draf *restock* TIDAK boleh mengubah stok maupun mencatat pengeluaran sebelum penjual menekan **Approve Restock**.
- Saat penjual menekan **Approve Restock**, sistem MUST secara atomik menambah `materials.stock_qty` dan mencatat entri `RESTOCK_EXPENSE` di `ledger_entries`. Penjual juga MUST dapat mengedit jumlah beli atau menolak draf *restock*.

**Acceptance Criteria:**
- Menyetujui pesanan yang menurunkan stok pita di bawah `min_stock` otomatis memunculkan 1 draf *restock* baru tanpa input manual penjual.
- Menekan **Approve Restock** langsung memperbarui sisa stok di `/inventory` dan menambah `RESTOCK_EXPENSE` di `/ledger`.

**Related User Story:** US-11

---

## 6. Non-Functional Requirements

### Performance
- **NFR-01:** Proses analisis agen AI (*Triage → Reasoning/Tools → Reply Composer*) pada kondisi jaringan normal MUST menargetkan respons cepat yang layak untuk demonstrasi langsung; indikator proses bertahap (*loading state*) wajib tampil agar pengguna mengetahui agen sedang bekerja. *(Target angka latensi spesifik dan batas timeout API dicatat di Bagian 8 sebagai `[ASUMSI]` untuk divalidasi saat pengujian).*
- **NFR-02:** Endpoint deterministik (login demo, simpan stok, halaman katalog, *ledger*, dan unduh PDF) MUST merespons dengan cepat tanpa memblokir antarmuka utama.

### Reliability
- **NFR-03:** Kegagalan panggilan LLM API (timeout, *rate limit*, atau format JSON tidak valid) MUST ditangani dengan *retry* ke *fallback model* dan pesan kesalahan yang mudah dipahami (tanpa *blank screen* atau *unhandled crash*).
- **NFR-04:** Kegagalan layanan email eksternal MUST tidak membatalkan transaksi pesanan yang sudah disetujui; status kirim email tercatat jelas dan dapat dicoba ulang (*retry*).
- **NFR-05:** Seluruh perubahan kritis pasca-*Approve* (order, stok, slot, pembukuan) MUST berjalan secara atomik (*database transaction*).
- **NFR-06:** Aplikasi *live deployment* dan repositori publik MUST tetap aktif dan dapat diakses tanpa hambatan otorisasi minimal hingga **19 Januari 2027 pukul 23.59 WIB**.

### Security & Privacy
- **NFR-07:** Seluruh query database untuk data operasional toko MUST memfilter berdasarkan `store_id` milik sesi aktif (*strict tenant isolation*).
- **NFR-08:** Kunci API rahasia (LLM API, kredensial email/SMTP, koneksi database) MUST disimpan di *environment variables* sisi server dan tidak pernah diekspos ke kode *client/browser* atau repositori publik.
- **NFR-09:** Seluruh kata sandi akun toko yang terdaftar MUST disimpan dalam bentuk *hash* yang aman (bukan *plain text*).
- **NFR-10:** Seluruh data contoh, akun demo, tangkapan layar, dan skenario simulasi MUST menggunakan **data sintetis/fiktif 100%** (tanpa data pribadi pelanggan nyata).

### Accessibility & Usability
- **NFR-11:** Antarmuka MUST menggunakan Bahasa Indonesia yang jelas dan konsisten (istilah teknis bahasa Inggris diperbolehkan sesuai konteks), dengan kontras teks yang nyaman dibaca serta indikator status yang tidak hanya bergantung pada warna (sertai ikon/label teks).
- **NFR-12:** Seluruh alur utama (`/order/[storeSlug]`, `/inbox`, `/approvals`, `/inventory`, `/ledger`) MUST memiliki navigasi sederhana yang dapat dioperasikan oleh penguji baru dalam 1 menit tanpa buku panduan.

### Compatibility
- **NFR-13:** Aplikasi web MUST bersifat *responsive* dan berjalan stabil pada browser modern versi terkini (Chrome, Edge, Safari, Firefox) baik pada resolusi desktop maupun ponsel (*mobile browser*).

### Scalability & Maintainability
- **NFR-14:** Seluruh logika bisnis (aturan katalog, perhitungan HPP, stok pecahan, *waste buffer*, *state machine* HITL) MUST berada di kode sumber backend yang terstruktur dan terpisah per tanggung jawab (UI, *business rules*, *AI orchestration*, akses data) agar mudah diaudit, diuji, dan dijelaskan oleh seluruh 3 anggota tim pengembang.

---

## 7. Scope

### In Scope (MVP — Must-Have)
- Isolasi B2B *Multi-Store* ringan (`store_id`), *1-Click Demo Login*, *Daftar Toko Baru* (*auto-seed* template), dan *Reset Data Demo*.
- Manajemen stok bahan baku pecahan (`lembar` `0,5`, `meter`, `batang`, `gram`, `pcs`), *quick stock opname*, dan katalog produk dengan BOM.
- *Public Store Order Link* (`/order/[storeSlug]`), *Inbox* paste DM/WA, **3 Preset Simulator**, dan endpoint webhook standar `POST /api/webhooks/chat-intake`.
- Orkestrasi AI Agent *Pure Code* **3-Stage Multi-Model Routing** (*Triage → Reasoning & Adaptive Tool Calling → Reply & Restock Composer*) dengan *fallback model* dan **Live Agent Reasoning Log**.
- Validasi 3 mode order (`PACKAGE`, `CUSTOM_ITEM`, `CUSTOM_BUDGET`), aturan min. 2 bunga, satuan *bundle*, **Non-Catalog Lock**, stok pecahan + 15% *waste buffer*, HPP (30% bahan / 70% jasa + *overhead* tetap Rp2.500), dan pengecekan kapasitas slot.
- **HITL Decision Gate** (`/approvals`): *Approve*, *Edit & Approve*, *Reject* (tanpa efek samping).
- Transaksi DB atomik, pembukuan otomatis (`/ledger`), **Nota/Bukti Pengambilan Bunga PDF** + pengiriman otomatis via **Email API**, dan **Draf Restock Proaktif (HITL Gate ke-2)**.

### Should-Have (Hanya Jika Seluruh In Scope Sudah Stabil)
- Template workflow opsional `n8n` (`/workflows/*.json`) untuk konektor masuk/keluar WhatsApp Bisnis di luar jalur kritis.
- Pengaturan kapasitas slot untuk tanggal khusus (mis. jadwal ujian atau musim wisuda).
- Filter daftar transaksi berdasarkan status pembayaran (`UNPAID` / `DP` / `PAID`).

### Out of Scope
- Integrasi langsung *Instagram Messaging API* (Meta Developer *App Review*) pada versi MVP.
- Ketergantungan wajib pada server *self-hosted* `n8n` agar aplikasi inti dapat berjalan.
- Manajemen multi-karyawan / peran (*RBAC*) di dalam satu toko.
- Pembayaran langganan SaaS otomatis dan *payment gateway* pelanggan.
- Aplikasi *native mobile* (Android/iOS) atau *desktop*.
- Pelacakan stok bahan habis pakai mikro (lem tembak, selotip, tusuk lidi) per unit.

---

## 8. Assumptions, Open Questions & Risks

- **`[ASUMSI]` Target latensi & biaya:** Proses analisis agen 3 tahap ditargetkan selesai dalam waktu `< 8–12 detik` pada koneksi stabil dengan biaya per order minimal menggunakan model ringan untuk *Triage* dan *Composer*.
- **`[ASUMSI]` Nilai *overhead* tetap & *waste buffer*:** Nilai *overhead* kemasan tetap (`Rp2.500/order`) dan *waste buffer* kertas *wrapping* (`15%`) digunakan sebagai default template awal yang dapat disesuaikan nanti pada katalog/pengaturan toko.
- **`[ASUMSI]` Validasi lanjutan lapangan:** Karena wawancara primer baru mencakup `n = 1` (P1), tim akan melengkapi konteks latar belakang dengan data sekunder resmi UMKM Indonesia (serta tetap jujur mencantumkan ukuran sampel P1) pada dokumen Proposal.
- **`[PERTANYAAN]` Pilihan layanan email produksi:** Apakah pengiriman email Nota PDF akan menggunakan Resend dengan domain kustom terverifikasi, atau SMTP (mis. Gmail App Password melalui library SMTP) agar langsung dapat mengirim ke sembarang alamat email penguji tanpa verifikasi domain?
- **`[RISIKO]` Jadwal ketat 16 hari menuju *code freeze* (6 Januari 2027):** Dengan hanya ~11–12 hari kerja efektif pengembangan untuk 3 *web developer*, penundaan spesifikasi atau melebarnya fitur *Should-Have* berisiko mengorbankan kestabilan *live demo*. *Mitigasi:* Kunci *contract* API dan skema DB lebih awal, kerjakan paralel (FE / BE / AI), dan bekukan seluruh fitur *Should-Have* jika 5 pilar *Must-Have* belum lulus uji pada 1 Januari 2027.
- **`[RISIKO]` Verifikasi pengiriman email saat pengujian mandiri:** Mode *sandbox* pada beberapa penyedia email membatasi penerima hanya ke alamat pemilik akun. *Mitigasi:* Pastikan pengujian pengiriman dilakukan ke email eksternal nyata minimal 3 hari sebelum batas pengumpulan.
- **`[RISIKO]` Kualitas & konsistensi *Tool Calling* model LLM:** Perubahan respons API eksternal atau kesalahan format JSON dapat menghentikan alur agen. *Mitigasi:* Gunakan skema validasi ketat pada input/output *tool*, pilih model dengan dukungan *function calling* stabil, dan sediakan *fallback model* otomatis.

---

## 9. Changelog

| Versi | Tanggal | Perubahan | Alasan |
|---|---|---|---|
| 1.0 | 21 Des 2026 | Dokumen PRD awal (11 User Stories, 12 FR, 14 NFR, Scope In/Out). | Baseline spesifikasi produk. |
| 1.1 | 21 Des 2026 | Pembaruan nama merek produk dari *Bloom Copilot* menjadi **Arumpuspa**. | Finalisasi identitas merek. |
