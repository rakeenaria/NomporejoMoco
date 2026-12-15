# Nomporejo Moco — Sistem Informasi & Katalog Perpustakaan Desa Nomporejo

**🌐 Website: [nomporejomoco.vercel.app](https://nomporejomoco.vercel.app)**

**Nomporejo Moco** adalah aplikasi web katalog publik dan manajemen sirkulasi perpustakaan untuk **Desa Nomporejo**. Awalnya dikembangkan sebagai proyek **KKN (Kuliah Kerja Nyata)** untuk mendigitalisasi **1.000 koleksi buku Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024**, proyek ini telah dikembangkan ulang menggunakan stack modern **React + TypeScript + Tailwind CSS + Supabase PostgreSQL**.

---

## Fitur Utama

### Katalog Publik (Tanpa Login)
- **Eksplorasi 1.000 Buku Asli Perpusnas RI 2024** yang diekstrak langsung dari dokumen resmi inventaris bantuan (`assets/daftar buku bantuan perpusnas.xlsx`).
- **Buku 3D Interaktif** di hero dan halaman detail: bisa diputar dengan geser (drag), serta slider buku unggulan dengan efek 3D saat disorot mouse.
- **Pencarian Instan & Filter Lengkap:** Cari berdasarkan judul, nomor inventaris, atau penulis; filter menurut 7 kategori bacaan, lokasi rak (`Rak A / Kardus 1–5`, `Rak B / Kardus 6`, `Rak C / Kardus 7`), status ketersediaan, serta urutan tampil.
- **Tampilan Grid & Tabel + Pagination** yang responsif di desktop maupun ponsel.
- **Sampul Asli & Sampul Tipografi Otomatis:** 100 buku memakai foto sampul asli; buku lainnya mendapat sampul tipografi tematik sesuai kategori agar tidak ada tampilan gambar rusak.
- **Halaman Detail Buku** lengkap dengan nomor inventaris, lokasi rak, status pinjam, informasi layanan perpustakaan, serta rekomendasi buku serupa.
- **Bagian Tentang** dengan peta lokasi Desa Nomporejo.

### Panel Admin Pustakawan (`/admin`)
- **Ringkasan & Analitik:** KPI total koleksi, buku tersedia, buku dipinjam, peminjaman terlambat, grafik distribusi kategori (`Recharts`), dan sebaran rak/kardus.
- **CRUD Koleksi Buku Lengkap:** Tambah buku dengan nomor inventaris otomatis, edit metadata, upload & pratinjau foto sampul, hapus dengan dialog konfirmasi, dan **Export 1.000+ buku ke CSV**.
- **Sirkulasi Peminjaman & Pengembalian:** Pencarian buku tersedia secara *autocomplete*, pencatatan identitas warga (nama, dusun RT/RW, kontak, jatuh tempo), penanda keterlambatan otomatis, dan 1-klik pengembalian buku.
- **Pengaturan Perpustakaan:** Ubah jam operasional, alamat, batas hari pinjam, dan pengumuman katalog publik secara dinamis.

### Dua Mode Data
- **Supabase (produksi):** jika `.env` berisi kredensial Supabase, aplikasi memakai **Supabase PostgreSQL, Supabase Auth, dan Supabase Storage** dengan kebijakan *Row Level Security (RLS)*. Login admin memakai email & password akun pustakawan.
- **Mode Demo Lokal:** jika `.env` kosong, katalog publik tetap berjalan penuh dengan 1.000 buku asli yang dimuat di browser. Panel admin membutuhkan Supabase, karena login admin hanya tersedia melalui Supabase Auth.

### Performa
- **Sampul WebP responsif:** setiap sampul tersedia dalam ukuran 320, 480, dan 800 px, sehingga browser hanya mengunduh ukuran yang sesuai layar.
- **Cache data di memori:** kembali dari halaman detail ke katalog tampil instan tanpa memanggil ulang database; cache otomatis dikosongkan setiap kali admin menyimpan perubahan.
- **Kode admin dimuat terpisah:** pengunjung katalog tidak ikut mengunduh kode panel admin dan grafik.
- **Kompresi upload otomatis:** sampul yang diupload admin diperkecil menjadi JPEG maksimal 800 px sebelum disimpan ke Supabase Storage.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, React Router v7
- **Styling:** Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans & Poppins
- **Visualisasi Data:** Recharts
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Hosting:** Vercel
- **Data Pipeline:** Python
  - `scripts/extract_books.py`: ekstraksi Excel Perpusnas → `src/data/books.json` & `supabase/seed.sql`
  - `scripts/upgrade_covers_hd.py`: mengambil sampul HD dari PDF resmi portal BUDI Kemendikdasmen (butuh `pypdfium2`)
  - `scripts/optimize_covers.py`: membuat versi WebP sampul (butuh `Pillow`)

---

## Cara Menjalankan Lokal

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server (tanpa .env otomatis aktif dalam Mode Demo Lokal)
npm run dev

# 3. Build produksi
npm run build
```

---

## Panduan Menghubungkan ke Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi file [`supabase/schema.sql`](./supabase/schema.sql) untuk membuat tabel `books`, `borrowings`, `library_settings`, index, RLS policy, dan storage bucket `book-covers`.
3. Masih di **SQL Editor**, jalankan isi file [`supabase/seed.sql`](./supabase/seed.sql) untuk memasukkan seluruh **1.000 buku asli Perpusnas RI**, contoh data sirkulasi, dan pengaturan default.
4. Buat akun pustakawan di menu **Authentication → Users → Add User**.
5. Salin `.env.example` menjadi `.env` lalu masukkan Project URL dan Anon Key Anda:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

6. Restart `npm run dev`. Status sumber data bisa dicek di **Panel Admin → Pengaturan**.

> Jangan commit file `.env`. File ini sudah masuk `.gitignore`.

---

## Deploy ke Vercel

1. Di dashboard Vercel, pilih **Add New → Project** lalu import repository GitHub ini. Vercel otomatis mendeteksi Vite (build `npm run build`, output `dist`).
2. Di **Settings → Environment Variables**, tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Setiap `git push` ke branch `main` otomatis memicu deploy production. Push ke branch lain menghasilkan *preview deployment* dengan URL tersendiri.

File [`vercel.json`](./vercel.json) sudah mengatur:
- **Rewrite SPA:** semua rute (misalnya `/buku/...` atau `/admin`) diarahkan ke `index.html`, sehingga halaman tidak 404 saat di-refresh.
- **Cache:** file di `/assets/` disimpan browser selama 1 tahun (nama filenya berubah setiap build), gambar di `/images/` selama 7 hari.

---

## Mengelola Sampul Buku

- **Upload lewat Panel Admin:** sampul otomatis dikompres dan disimpan di Supabase Storage. Tidak perlu langkah tambahan.
- **Sampul lokal** (`public/images/covers/book-<id>.png|jpg`): setelah menambah atau mengganti file, buat ulang versi WebP lalu commit hasilnya di `public/images/covers/webp/`:

```bash
pip install Pillow              # cukup sekali
python scripts/optimize_covers.py
```

Jika versi WebP tidak ditemukan, aplikasi otomatis memakai file sampul asli.

> Untuk **mengganti** sampul buku yang sudah ada, sebaiknya upload lewat Panel Admin: nama filenya selalu baru, sehingga pengunjung langsung melihat sampul terbaru. Jika file lokal diganti dengan nama yang sama, pengunjung bisa masih melihat versi lama hingga 7 hari karena cache.

---

## Memperbarui Dataset dari Excel

Jika daftar buku di `assets/daftar buku bantuan perpusnas.xlsx` diperbarui, jalankan ulang skrip ekstraktor:

```bash
npm run extract:books
```

Skrip akan memperbarui `src/data/books.json` dan `supabase/seed.sql` secara otomatis.
