# QR-SURGERY — Scan · Verify · Safe

Aplikasi web mobile-first berbentuk **PWA (Progressive Web App)** berbasis **React + Vite + TypeScript + Tailwind CSS** dan **Supabase** (Auth, PostgreSQL + RLS, dan Storage) untuk memverifikasi ketepatan **pasien, jenis tindakan, dan lokasi/sisi operasi** menggunakan **QR Code** serta **WHO Surgical Safety Checklist** (Sign In, Time Out, Sign Out).

## Fitur Keamanan & Peran Pengguna

- **Database Online + Row Level Security (RLS)**: Hak akses dibatasi langsung di PostgreSQL (`supabase/schema.sql`), bukan sekadar menyembunyikan tombol di UI.
  - **Admin (`admin`)**: Mendaftarkan pasien, mengubah data & jadwal/rencana operasi, menonaktifkan/mengaktifkan pasien, mengunggah foto ke Supabase Storage, serta mengunduh & mencetak gelang QR.
  - **Perawat (`nurse`)**: Memindai QR gelang pasien, melihat profil & status kesesuaian, verifikasi lokasi operasi, mengisi checklist berurutan, dan melihat riwayat audit. Perawat **tidak dapat** membuat, mengubah, atau menonaktifkan data pasien.
- **QR Code URL Tanpa Data Pribadi**: Gelang pasien hanya memuat URL `https://<domain>/p/<id-acak>`, tanpa nama, tanggal lahir, No. RM, maupun diagnosis di dalam QR.
- **Scan Langsung Membuka Profil**: Pemindaian dari kamera aplikasi maupun kamera bawaan HP langsung membuka `/p/<id-acak>`. Jika petugas belum login, aplikasi meminta login terlebih dahulu lalu otomatis mengarahkan kembali ke profil pasien tersebut.
- **Aturan Keselamatan Bedah**:
  - Status *"Sesuai"* dihitung dari perbandingan nyata data pasien vs `surgical_plans`.
  - Pilihan sisi (**Kanan / Kiri**) selalu dimulai kosong dan memblokir tombol **Lanjut** jika tidak cocok dengan persetujuan operasi.
  - Status **"Verifikasi Berhasil"** hanya muncul bila checklist `3/3` (*Sign In → Time Out → Sign Out*) selesai lengkap beserta jejak petugas dan waktu.

---

## Panduan Setup Supabase untuk Pemula

### 1. Buat Proyek Supabase
1. Buka [supabase.com](https://supabase.com) dan masuk (atau buat akun gratis).
2. Klik **New Project**, pilih organisasi, beri nama proyek (misal `qr-surgery`), buat password database, pilih region terdekat (misal *Singapore*), lalu klik **Create new project**.

### 2. Jalankan Skema SQL, Storage & RLS
1. Di sidebar kiri Supabase Dashboard, buka **SQL Editor** → **New query**.
2. Salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) ke editor, lalu klik **Run**.
3. Pastikan muncul status **Success**. Skrip ini otomatis membuat:
   - Tabel `profiles`, `patients`, `surgical_plans`, `verifications`, `notifications`, `notification_reads`
   - Kebijakan **Row Level Security (RLS)** untuk `admin` dan `nurse`
   - Bucket Storage privat `surgical-photos` untuk foto pasien & avatar petugas

### 3. Ambil Kredensial Frontend (Tanpa Service Role Key!)
1. Buka **Project Settings** (ikon gerigi) → **API**.
2. Salin:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **Project API keys → `anon` `public`** (`VITE_SUPABASE_ANON_KEY`)
   > ⚠️ **PENTING:** Jangan pernah menaruh `service_role` key di file `.env` frontend atau Vercel!

### 4. Konfigurasi `.env.local` di Lokal
Salin `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Isi nilainya:
```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

---

## Cara Membuat Akun Admin Pertama & Akun Perawat

1. Buka Supabase Dashboard → **Authentication** → **Users** → klik **Add user** → **Create new user**.
2. Masukkan email dan password untuk Admin pertama (contoh: `admin@rs-anda.id`), centang **Auto Confirm User**, lalu klik **Create user**.
   - Trigger database otomatis membuat baris baru di tabel `public.profiles` dengan `role = 'nurse'`.
3. Jadikan akun tersebut **Admin** melalui **SQL Editor** (jalankan perintah berikut):
   ```sql
   UPDATE public.profiles
   SET
     role = 'admin',
     nama = 'Admin Bedah Sentral',
     nip = '19880101',
     jabatan = 'Administrator IBS'
   WHERE email = 'admin@rs-anda.id';
   ```
4. Untuk menambah akun **Perawat**, ulangi langkah **Add user** di **Authentication → Users** (default otomatis `role = 'nurse'`), lalu lengkapi nama & NIP-nya via SQL atau menu **Profil → Ubah Profil** setelah perawat login:
   ```sql
   UPDATE public.profiles
   SET
     nama = 'Suster Rissa',
     nip = '564378',
     jabatan = 'Perawat Bedah Senior'
   WHERE email = 'rissa@rs-anda.id';
   ```

---

## Menjalankan di Lokal

```bash
npm install
npm run dev
```
Buka `http://localhost:5173/` di browser.

---

## Deploy ke Vercel & Environment Variables

1. Push kode ke GitHub (pastikan `.env.local` tidak ikut ter-commit; sudah terlindungi di `.gitignore`).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → impor repository Anda (*Framework*: **Vite**, *Build Command*: `npm run build`, *Output Directory*: `dist`).
3. Di menu **Environment Variables** Vercel, tambahkan variabel berikut untuk **Production** (dan *Preview* bila perlu):

| Name | Value |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `anon public key` dari Supabase Dashboard → Settings → API |
| `VITE_PUBLIC_APP_URL` | *(Opsional)* URL domain Vercel Anda, misal `https://qr-surgery.vercel.app` |

4. Klik **Deploy**. Setelah selesai, tambahkan URL Vercel Anda di Supabase Dashboard → **Authentication** → **URL Configuration** → **Site URL** & **Redirect URLs** (`https://qr-surgery.vercel.app/**`) agar fitur *Reset Password* berfungsi lancar.

---

## Skenario Uji (Laptop Admin + HP Perawat)

1. **Admin di Laptop**: Login sebagai Admin → buka **Kelola Pasien & QR** → daftarkan pasien baru (unggah foto, isi No. RM unik, diagnosis, tindakan, lokasi, sisi, jadwal operasi) → klik **Simpan & Buat QR** → cetak atau unduh gambar gelang QR.
2. **Perawat di HP**: Login sebagai Perawat pada aplikasi PWA (atau langsung arahkan kamera bawaan HP ke QR gelang `https://<domain>/p/<id-acak>`).
   - Jika belum login, diarahkan ke layar Login lalu otomatis kembali ke profil pasien tersebut.
   - Halaman **Data Pasien** menampilkan foto, nama, No. RM, diagnosis, tindakan, lokasi operasi, dan status kesesuaian nyata.
   - Lanjutkan **Verifikasi Lokasi Operasi** → **Checklist Keselamatan (3/3)** → **Verifikasi Berhasil**.
   - Jika perawat mencoba mengubah/menonaktifkan pasien secara langsung melalui API, database menolaknya melalui kebijakan **RLS**.
