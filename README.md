# Nomporejo Moco — Sistem Informasi & Katalog Perpustakaan Desa Nomporejo

**Nomporejo Moco** adalah aplikasi web katalog publik dan manajemen sirkulasi perpustakaan untuk **Desa Nomporejo**. Awalnya dikembangkan sebagai proyek **KKN (Kuliah Kerja Nyata)** untuk mendigitalisasi **1.000 koleksi buku Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024**, proyek ini telah dikembangkan ulang menggunakan stack modern **React + TypeScript + Tailwind CSS + Supabase PostgreSQL**.

---

## Fitur Utama 

### Katalog Publik (Tanpa Login)
- **Eksplorasi 1.000 Buku Asli Perpusnas RI 2024** yang diekstrak langsung dari dokumen resmi inventaris bantuan (`assets/daftar buku bantuan perpusnas.xlsx`).
- **Pencarian Instan & Filter Lengkap:** Cari berdasarkan judul, nomor inventaris, atau penulis; filter menurut 7 kategori bacaan, lokasi rak (`Rak A / Kardus 1–5`, `Rak B / Kardus 6`, `Rak C / Kardus 7`), status ketersediaan, serta urutan tampil.
- **Tampilan Grid & Tabel + Pagination** yang cepat dan responsif di desktop maupun ponsel.
- **Sampul Tipografi Otomatis:** Memasangkan foto sampul asli untuk buku yang tersedia dan menghasilkan sampul tipografi tematik sesuai kategori agar tidak ada tampilan gambar rusak.
- **Halaman Detail Buku** lengkap dengan nomor inventaris, lokasi rak, status pinjam, informasi layanan perpustakaan, serta rekomendasi buku serupa.

### Panel Admin Pustakawan (`/admin`)
- **Ringkasan & Analitik:** KPI total koleksi, buku tersedia, buku dipinjam, peminjaman terlambat, grafik distribusi kategori (`Recharts`), dan sebaran rak/kardus.
- **CRUD Koleksi Buku Lengkap:** Tambah buku dengan nomor inventaris otomatis, edit metadata, upload & pratinjau foto sampul, hapus dengan dialog konfirmasi, dan **Export 1.000+ buku ke CSV**.
- **Sirkulasi Peminjaman & Pengembalian:** Pencarian buku tersedia secara *autocomplete*, pencatatan identitas warga (nama, dusun RT/RW, kontak, jatuh tempo), penanda keterlambatan otomatis, dan 1-klik pengembalian buku.
- **Pengaturan Perpustakaan:** Ubah jam operasional, alamat, batas hari pinjam, dan pengumuman katalog publik secara dinamis.
- **Dual-Mode Arsitektur (Supabase Live + Mode Demo Portofolio):**
  - Otomatis berjalan dalam **Mode Demo Lokal (`localStorage`)** menggunakan 1.000 buku asli jika kredensial `.env` Supabase belum diatur, dilengkapi tombol **1-Klik Masuk Mode Demo Admin** agar reviewer/recruiter dapat langsung menguji seluruh fitur.
  - Begitu `.env` Supabase diisi, aplikasi langsung beralih ke **Supabase PostgreSQL, Supabase Auth, dan Supabase Storage** dengan kebijakan *Row Level Security (RLS)*.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, React Router v7
- **Styling:** Tailwind CSS v4, Lucide Icons, Newsreader & Plus Jakarta Sans
- **Visualisasi Data:** Recharts
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Data Pipeline:** Python (`scripts/extract_books.py`) untuk ekstraksi Excel Perpusnas → `src/data/books.json` & `supabase/seed.sql`

---

## Cara Menjalankan Lokal

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server (langsung aktif dalam Mode Demo 1.000 buku)
npm run dev

# 3. Build produksi
npm run build
```

---

## Panduan Menghubungkan ke Supabase (Database Cloud Asli)

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi file [`supabase/schema.sql`](./supabase/schema.sql) untuk membuat tabel `books`, `borrowings`, `library_settings`, index, RLS policy, dan storage bucket `book-covers`.
3. Masih di **SQL Editor**, jalankan isi file [`supabase/seed.sql`](./supabase/seed.sql) untuk memasukkan seluruh **1.000 buku asli Perpusnas RI**, contoh data sirkulasi, dan pengaturan default.
4. Buat akun pustakawan di menu **Authentication → Users → Add User**.
5. Salin `.env.example` menjadi `.env` lalu masukkan Project URL dan Anon Key Anda:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

6. Restart `npm run dev` — badge di header otomatis berubah menjadi **Supabase PostgreSQL**.

---

## Memperbarui Dataset dari Excel

Jika daftar buku di `assets/daftar buku bantuan perpusnas.xlsx` diperbarui, jalankan ulang skrip ekstraktor:

```bash
npm run extract:books
```

Skrip akan memperbarui `src/data/books.json` dan `supabase/seed.sql` secara otomatis.
