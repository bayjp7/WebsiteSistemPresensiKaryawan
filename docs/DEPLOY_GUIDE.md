# Panduan Deployment Produksi (100% Gratis Tanpa Kartu Kredit) — Attendify

Panduan ini menyajikan cara paling praktis men-deploy **Frontend SPA + Backend REST API OOP Attendify** ke **HTTPS** tanpa verifikasi kartu pembayaran (*payment card*):
- **Opsi Utama (Direkomendasikan — 0 Kartu Kredit):** **Fullstack di Vercel** (Frontend Static + Backend Express Serverless `/api/*` dalam 1 domain HTTPS) + **Supabase Cloud**.
- **Opsi Alternatif (Terpisah):** Frontend di Vercel + Backend di Render/Railway (jika memiliki akun non-card atau kartu verifikasi).

Karena berjalan di **HTTPS**, fitur **GPS perangkat asli (`navigator.geolocation`)** dan **Peta Geofence Interaktif** dapat langsung dicoba dari HP maupun laptop di area **Fakultas Ilmu Komputer UPNVJ**.

---

## Opsi Utama — Deploy Fullstack di Vercel (100% Gratis & Tanpa Kartu Kredit)

Repo sudah dilengkapi [`api/index.js`](../api/index.js), [`package.json`](../package.json), dan [`vercel.json`](../vercel.json) sehingga Frontend (`frontend/`) dan Backend OOP (`backend/src/*` via `/api/*`) otomatis terpasang dalam 1 proyek Vercel tanpa perlu mengubah [`frontend/config.js`](../frontend/config.js).

### Langkah 1 — Siapkan 3 Kunci Supabase
Buka file lokal `backend/.env` di laptop Anda (atau buka Dashboard Supabase → **Project Settings → API**) dan siapkan 3 nilai ini:
1. `SUPABASE_URL`
2. `SUPABASE_ANON_KEY`
3. `SUPABASE_SERVICE_ROLE_KEY`

### Langkah 2 — Import & Deploy di Vercel
1. Buka [https://vercel.com](https://vercel.com) → login menggunakan akun **GitHub** (`bayjp7`).
2. Klik **Add New...** → **Project**.
3. Cari repositori **`WebsiteSistemPresensiKaryawan`** → klik **Import**.
4. Pada halaman **Configure Project**:
   - **Project Name:** bebas (misal `attendify-upnvj`)
   - **Framework Preset:** pilih **`Other`**
   - **Root Directory:** biarkan `./` *(jangan diubah)*
   - **Build and Output Settings:** biarkan default *(sudah otomatis membaca `vercel.json`)*
5. Buka bagian **Environment Variables** (tepat di bawahnya), lalu tambahkan satu per satu:
   | Name (Key) | Value |
   | :--- | :--- |
   | `SUPABASE_URL` | *(tempel dari `backend/.env`)* |
   | `SUPABASE_ANON_KEY` | *(tempel dari `backend/.env`)* |
   | `SUPABASE_SERVICE_ROLE_KEY` | *(tempel dari `backend/.env`)* |
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | *(isi teks acak panjang minimal 32 karakter, misal kombinasi huruf+angka)* |
   | `DEMO_DEFAULT_PASSWORD` | `attendify123` |
6. Klik tombol **Deploy** dan tunggu ±30–60 detik hingga selesai.

### Langkah 3 — Verifikasi Backend & Frontend Live
Setelah mendapat domain Vercel (misal `https://attendify-upnvj.vercel.app`):
1. **Cek Backend API:** buka `https://attendify-upnvj.vercel.app/api/health` → pastikan muncul JSON `"status": "online"`.
2. **Cek Aplikasi Utama:** buka `https://attendify-upnvj.vercel.app` di laptop/HP.
3. Login ke **Portal Karyawan** dan **Panel Admin HRD**, izinkan akses **Lokasi (GPS)** browser, dan uji Peta Geofence FIK UPNVJ, mode `WFO / Hybrid / WFH`, serta cetak PDF A4 berkop resmi.

---

## Opsi Alternatif — Backend Terpisah di Render / Railway

Jika di kemudian hari ingin memisahkan backend ke server tersendiri (dengan [`render.yaml`](../render.yaml)):
1. Deploy folder `backend/` di Render (*Web Service* manual) atau Railway dengan Environment Variables yang sama + `SERVE_FRONTEND=false` dan `FRONTEND_ORIGIN=https://*.vercel.app,http://localhost:5500`.
2. Isi URL backend tersebut (diakhiri `/api`) pada [`frontend/config.js`](../frontend/config.js), lalu deploy ulang frontend di Vercel.

---

### Catatan Keamanan
- File `backend/.env` sudah diabaikan oleh `.gitignore` dan **tidak boleh** di-commit ke GitHub (gunakan [`backend/.env.example`](../backend/.env.example) sebagai template).
- Pengembangan lokal tetap berjalan seperti biasa: `cd backend && npm start` (`http://localhost:4000`) + `python -m http.server 5500 --directory frontend` (`http://localhost:5500`).
