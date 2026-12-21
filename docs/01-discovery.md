# Discovery & Problem Analysis — Arumpuspa

- **Versi:** 1.1
- **Tanggal:** 11 Desember 2026
- **Status:** Approved
- **Penulis:** Tim Produk
- **Referensi:** [project-context.md](./project-context.md)

---

## 1. TL;DR

Pelaku usaha mikro buket bunga dan *custom gift* berbasis media sosial (Instagram/WhatsApp) menerima pesanan dalam bentuk chat tidak terstruktur sambil mengelola stok bahan terbatas, perhitungan harga/HPP *custom*, dan kapasitas produksi secara manual. Wawancara awal dengan penjual buket aktif (Responden P1, `n = 1`) mengonfirmasi bahwa pesanan masuk melalui DM Instagram, permintaan bunga di luar katalog sering terjadi, stok bahan terbatas, dan penjual terpaksa menyamakan harga paket dengan satuan demi menyederhanakan hitungan manual. Solusi yang diusulkan adalah *Agentic Operations Copilot* berbasis web dengan kendali manusia (*Human-in-the-Loop*) sebelum penguncian pesanan, pemotongan stok, dan pencatatan keuangan. Keputusan yang dibutuhkan saat ini: menyetujui rumusan masalah untuk langsung masuk ke pemotongan ruang lingkup MVP (*Scope*) sembari melengkapi wawancara tambahan (`n >= 3`) untuk memperkuat data Proposal.

---

## 2. Konteks & Alasan

Sektor *social commerce* — khususnya UMKM *made-to-order* seperti buket bunga buatan (*crochet*, *pipewire*, *artificial*) dan *custom gift* — tumbuh pesat di kalangan pelaku usaha mikro dan mahasiswa. Mayoritas usaha ini dijalankan secara mandiri (*one-man show*) tanpa staf admin atau akuntan.

Karakteristik operasional bisnis *custom gift* menjadikannya sangat relevan untuk kolaborasi *Human-AI* di sektor ekonomi digital:
1. **Input tidak terstruktur:** Pembeli memesan lewat pesan bebas (DM/WA) yang mencampur warna *wrapping*, jenis bunga, anggaran (*budget*), kartu ucapan, dan jam pengambilan dalam satu paragraf.
2. **Keputusan bernilai finansial & kapasitas:** Menerima pesanan berarti mengikat stok bahan terbatas, menetapkan margin keuntungan (HPP vs harga jual), dan berkomitmen pada waktu pengerjaan manual (*craft minutes*).
3. **Risiko eksekusi otonom penuh:** Jika AI langsung menyetujui pesanan atau menetapkan harga tanpa persetujuan penjual, usaha berisiko merugi (margin negatif), menjanjikan bahan yang habis, atau mengalami *overbooking* saat penjual memiliki jadwal lain. Oleh karena itu, mekanisme *Human-in-the-Loop* (gerbang persetujuan penjual) merupakan kebutuhan bisnis yang autentik.

---

## 3. Rumusan Masalah — Jobs-to-be-Done (JTBD)

```text
Core Job (Job Story):
When calon pembeli mengirim pesan pesanan buket custom (paket, pilih satuan, atau sesuai budget)
melalui DM Instagram atau WhatsApp,
I want to segera memastikan ketersediaan bahan, menghitung modal (HPP) dan harga jual yang aman,
memeriksa kelonggaran jadwal pengerjaan, serta mencatat pesanan secara rapi,
So I can membalas pembeli dengan cepat tanpa takut salah hitung (rugi), kehabisan bahan,
atau kewalahan mengatur antrean produksi dan pembukuan.

Dimensi Job:
- Functional: Menerjemahkan chat custom menjadi rincian item/bahan, menghitung harga & HPP akurat,
  memvalidasi stok terbatas serta slot pengerjaan, menerbitkan nota, dan memperbarui pembukuan otomatis.
- Emotional: Merasa tenang dan percaya diri saat menerima pesanan custom (tidak cemas salah hitung
  modal, lupa memotong stok, atau overbooking di hari sibuk).
- Social: Terlihat profesional dan responsif di mata pembeli melalui respons cepat, penawaran yang
  transparan, serta nota pesanan yang rapi layaknya toko mapan.

Current Workaround & Struggle:
- Solusi saat ini: Membalas DM secara manual, menjumlahkan harga per tangkai dan rangkaian di kepala
  atau kalkulator, menyamakan harga paket dengan satuan agar mudah dihitung, dan mengecek stok bahan
  secara fisik.
- Friksi / Hambatan: Perhitungan manual rawan salah margin (terutama untuk request sesuai budget dan
  bunga non-katalog), potongan kertas wrapping dan bahan terbatas sulit dilacak tanpa catatan stok,
  serta tidak ada catatan nota resmi maupun laporan laba-rugi otomatis.

Bukti: Wawancara primer Responden P1 (11 Des 2026) dan observasi katalog nyata usaha buket mikro.
Yang belum divalidasi: [ASUMSI] Frekuensi pesanan bulanan, kejadian rugi/bentrok jadwal secara
kuantitatif, serta metode pembukuan saat ini pada minimal 3–5 penjual berbeda.
```

---

## 4. Detail Temuan Riset & Validasi Masalah

### 4.1 Metodologi & Ukuran Sampel
- **Sumber primer:** Wawancara singkat via DM Instagram dengan **Responden P1** (penjual buket bunga pemula yang beroperasi ~3 bulan dengan katalog aktif di Instagram; identitas dianonimkan sesuai prinsip privasi data).
- **Ukuran sampel:** `n = 1` (**Kekuatan Bukti: Weak / Single Source**). Temuan ini sudah cukup untuk mengoreksi asumsi awal dan memvalidasi aturan katalog, namun belum cukup digeneralisasi sebagai pola pasar tanpa minimal 2–4 narasumber tambahan.

### 4.2 Temuan Mentah (*Nuggets*) vs Interpretasi

| Tema | Temuan Mentah (P1, 11 Des 2026) | Interpretasi & Implikasi Produk |
|---|---|---|
| **Channel Pesanan** | *"iya baru pasang katalog di IG and buat order juga via dm... baru 3 bulanan gw mulainya"* | Pesanan terjadi di **DM Instagram**, bukan hanya WhatsApp Bisnis. Sistem tidak boleh bergantung mutlak pada integrasi WhatsApp Bisnis. |
| **Struktur Biaya Merangkai** | *"iyaa 30% bahan 70% jasa"* (untuk rentang biaya 20k–30k) | Biaya merangkai (20k–30k) memiliki komponen nyata **30% bahan kemasan** dan **70% margin jasa**. Rumus HPP harus memisahkan biaya bahan baku vs nilai jasa agar laporan laba tidak bias. |
| **Workaround Harga** | *"harga pilih bunganya sendiri, sama yang udah jadi sama sih kak. soalnya biar lebih simple aja ngitungnya"* | Sinyal *workaround* nyata: penjual menyederhanakan strategi harga (paket = satuan) demi menghindari kerumitan hitung manual. |
| **Keterbatasan Stok** | *"ada stock cuma lumayan terbatas"* | Stok bahan baku bersifat terbatas; pengecekan stok sebelum menerima order serta peringatan *restock* sangat relevan. |
| **Permintaan Non-Katalog** | *"seringg kok yg request di luar itu, buat nentuinnya gw udah pasang harga tiap bunga and rangkaian nya jadi tinggal di jumlah"* | Permintaan bunga di luar katalog **sering terjadi**, bukan *edge case* langka. Agen wajib mengenali item non-katalog dan mewajibkan input/konfirmasi harga penjual di gerbang persetujuan. |

### 4.3 Penilaian Validasi Masalah (Status Saat Ini)

| Dimensi | Skor Awal (1–5) | Status Bukti | Keterangan |
|---|---|---|---|
| **Frekuensi** | `3` *(Sementara)* | `[ASUMSI]` | Katalog sudah banyak dan request non-katalog disebut *"sering"*, namun jumlah order per minggu/bulan belum terukur. |
| **Intensitas** | `3` *(Sementara)* | Campuran (P1 + `[ASUMSI]`) | Stok terbatas & hitung manual sudah terkonfirmasi; dampak kerugian finansial nyata dan bentrok slot masih perlu data tambahan. |
| **Existing Workarounds** | `4` | Terkonfirmasi (P1) | Penjual secara sadar menyamakan harga paket dan satuan serta menjumlah manual harga per bunga demi mempermudah proses. |
| **Willingness to Pay (WTP)** | `2` *(Sementara)* | `[ASUMSI]` | Belum ditanyakan ke responden; pelaku mikro pemula umumnya sensitif harga sehingga model *freemium*/biaya rendah lebih realistis. |

> **Catatan Validasi:** Dengan bukti `n = 1`, status validasi berada di kategori **Perlu Pendalaman Bukti (*Investigate More*)** untuk keperluan data Proposal, namun masalah operasional katalog sudah cukup konkret untuk melanjutkan perancangan MVP secara paralel.

### 4.4 Evaluasi Solusi Eksisting & Alternatif

| Alternatif Eksisting | Cara Kerja Saat Ini | Kekurangan untuk UMKM Buket Custom |
|---|---|---|
| **Manual (Kalkulator + Notes/Excel + DM)** | Penjual membaca chat, hitung manual, balas DM, dan cek fisik bahan. | Lambat saat ramai, rawan salah margin untuk *custom budget*, stok tidak otomatis terpotong, tanpa nota/pembukuan terintegrasi. |
| **Aplikasi POS Kasir Umum (mis. Moka, Majoo, BukuWarung)** | Pencatatan transaksi SKU tetap di kasir. | Dirancang untuk produk jadi dengan SKU tetap; tidak memproses pesan chat bebas, tidak mendukung komposisi *custom budget*, satuan *bundle* bunga, *waste buffer* kertas wrapping, maupun kapasitas menit merangkai. |
| **Chatbot AI Umum (ChatGPT / Gemini Chat)** | Penjual menyalin chat ke AI untuk meminta saran balasan. | Tidak terhubung ke database stok/katalog/slot aktual, rawan salah hitung matematika (*hallucination*), dan tidak mengeksekusi transaksi DB atau nota. |

### 4.5 Keputusan yang Berubah Karena Temuan Riset
1. **Pergeseran posisi channel masuk:** Dari semula berfokus pada *WhatsApp Bisnis* menjadi **DM Instagram & WhatsApp (*channel-agnostic chat intake*)** disertai simulator bawaan untuk pengujian mandiri.
2. **Kenaikan prioritas skenario *Non-Catalog* & *Limited Stock*:** Menjadi skenario inti demo (bukan fitur pelengkap) karena terbukti sering terjadi pada Responden P1.
3. **Penyesuaian pemodelan biaya merangkai:** Memperjelas pemisahan komponen 30% bahan kemasan vs 70% jasa merangkai dalam perhitungan HPP dan estimasi laba.
4. **Penyederhanaan arsitektur orkestrasi:** Mengurangi ketergantungan pada server perantara eksternal (`n8n`) agar beban pemeliharaan tim lebih ringan dan aplikasi lebih stabil saat diuji langsung.

---

## 5. Asumsi Berisiko, Risiko Utama, & Pertanyaan Terbuka

- **`[ASUMSI]` Intensitas bentrok jadwal & pembukuan:** Diasumsikan penjual sering kewalahan melacak slot harian dan omzet/laba bulanan. *Cara uji termurah:* 3 pertanyaan lanjutan ke P1 dan 2–4 penjual buket/hampers lain via DM/kuesioner.
- **`[RISIKO]` Hambatan input awal (*Cold Start*):** Penjual UMKM mungkin enggan menginput puluhan bahan baku, satuan, dan resep BOM satu per satu di awal penggunaan. *Mitigasi di desain MVP:* Sediakan *template* katalog dan bahan baku standar buket (*seed preset*) yang bisa langsung diedit, serta mode *quick stock opname*.
- **`[RISIKO]` Persepsi "Parser + CRUD Biasa":** Jika alur agen selalu statis, sistem berisiko dinilai bukan agen otonom adaptif. *Mitigasi:* Agen harus menggunakan *function calling* adaptif (memilih tool sesuai mode order, mencari substitusi bahan saat stok kurang, dan memicu alur *restock* proaktif saat stok menipis).
- **`[RISIKO]` Tenggat waktu 26 hari (6 Januari 2027):** Cakupan 3 mode order, stok pecahan + *waste buffer*, nota PDF, pembukuan, dan integrasi eksternal cukup padat untuk 3 developer. *Mitigasi:* Pemotongan ruang lingkup ketat antara *Must-Have* dan *Should-Have* pada dokumen Scope berikutnya.
- **`[PERTANYAAN]`** Apakah seluruh tim teknis sepakat mengeksekusi orkestrasi agen 100% di kode backend (tanpa `n8n`), atau ada alasan khusus tetap mempertahankan `n8n` untuk jalur WhatsApp?
- **`[PERTANYAAN]`** Kapan target pengumpulan 2–4 responden tambahan selesai agar datanya bisa masuk ke Proposal Teknis?

---

## 6. Out of Scope

Pada tahap Discovery dan perencanaan MVP ini, hal-hal berikut secara eksplisit berada di luar cakupan:
- Integrasi langsung ke *Instagram Messaging API* (Meta App Review) secara *real-time* pada versi MVP (diposisikan pada *roadmap* pasca-kompetisi).
- Integrasi *payment gateway* otomatis (pencatatan status DP/lunas dilakukan manual oleh penjual pada sistem).
- Pelacakan stok bahan habis pakai berskala mikro (lem tembak, selotip, tusuk lidi) per unit — dimodelkan sebagai biaya *overhead* tetap per pesanan.
- Fitur *marketplace* publik, aplikasi *native mobile* (Android/iOS), atau manajemen multi-cabang/multi-karyawan.

---

## 7. Lampiran: Panduan Validasi Lanjutan (Untuk Penguatan Proposal)

Untuk menaikkan kekuatan bukti dari `Weak (n = 1)` menjadi minimal `Moderate (n >= 3–5)` sebelum finalisasi Proposal Teknis, ajukan 4 pertanyaan singkat berikut kepada P1 (lanjutan) dan 2–4 penjual buket/hampers mahasiswa lainnya:

1. **Frekuensi:** *"Rata-rata sebulan masuk berapa pesanan (hari biasa vs musim wisuda/hari besar)?"*
2. **Kerugian Nyata (*Intensity*):** *"Pernah nggak kejadian salah hitung modal/harga, bahan ternyata kurang pas udah deal, atau jadwal keteteran gara-gara kebanyakan order di hari yang sama? Ceritain 1 kejadian paling ribetnya."*
3. **Pencatatan & Nota:** *"Sekarang nyatet daftar pesanan, status DP/lunas, sama untung-rugi bulanan pakai apa? Biasanya ngasih nota ke pembeli atau cuma chat biasa?"*
4. **Waktu Terbuang:** *"Kira-kira butuh waktu berapa lama buat ngecek bahan, ngitung harga, dan mastiin jadwal untuk 1 pesanan custom dari chat masuk sampai deal?"*

---

## 8. Changelog

| Versi | Tanggal | Perubahan | Alasan |
|---|---|---|---|
| 1.0 | 11 Des 2026 | Dokumen awal analisis masalah, JTBD, temuan P1, dan panduan validasi lanjutan. | Baseline Discovery. |
| 1.1 | 21 Des 2026 | Pembaruan nama merek produk dari *Bloom Copilot* menjadi **Arumpuspa**. | Finalisasi identitas merek. |
