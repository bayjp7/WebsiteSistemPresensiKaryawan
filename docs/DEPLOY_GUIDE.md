# Panduan Deployment Produksi (Frontend Vercel + Backend Render/Railway) — Attendify

Panduan ini mengikuti arsitektur terpisah sesuai `README.md`:
- **Frontend SPA (HTML/CSS/JS OOP)** → **Vercel** (HTTPS)
- **Backend REST API OOP (Node.js + Express)** → **Render** atau **Railway** (HTTPS)
- **Database, Auth & Storage** → **Supabase Cloud**

Karena keduanya berjalan di **HTTPS**, fitur **GPS perangkat asli (`navigator.geolocation`)** dan **Peta Geofence Interaktif** dapat langsung dicoba dari HP maupun laptop di area **Fakultas Ilmu Komputer UPNVJ**.

---

## Langkah 1 — Deploy Backend REST API di Render (atau Railway)

### A. Menggunakan Render (Direkomendasikan — Gratis)
1. Push branch terbaru ke repositori GitHub (`bayjp7/WebsiteSistemPresensiKaryawan`).
2. Buka [https://render.com](https://render.com) → login dengan akun GitHub.
3. Klik **New +** → **Blueprint** (atau **Web Service**) → pilih repositori `WebsiteSistemPresensiKaryawan`.
   - Render otomatis membaca file [`render.yaml`](../render.yaml) (`rootDir: backend`, `SERVE_FRONTEND=false`, `FRONTEND_ORIGIN=https://*.vercel.app,...`).
4. Isi **Environment Variables** rahasia di dashboard Render:
   | Key | Sumber Nilai |
   | :--- | :--- |
   | `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
   | `SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon public` key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key |
   | `JWT_SECRET` | Otomatis digenerate oleh Render (atau string acak 32+ karakter) |
   | `FRONTEND_ORIGIN` | `https://*.vercel.app,http://localhost:5500` |
   | `SERVE_FRONTEND` | `false` |
5. Klik **Apply / Deploy** dan tunggu status **Live**.
6. Catat URL Backend Anda (misal: `https://attendify-api-upnvj.onrender.com`) lalu uji dengan membuka:
   `https://attendify-api-upnvj.onrender.com/api/health` → pastikan tampil `"status": "online"`.

### B. Alternatif: Menggunakan Railway
1. Buka [https://railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Pada **Settings → Root Directory**, isi `backend`.
3. Pada tab **Variables**, masukkan variabel yang sama seperti tabel di atas (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `FRONTEND_ORIGIN=https://*.vercel.app`, `NODE_ENV=production`).
4. Generate Public Domain di **Settings → Networking** lalu uji `/api/health`.

---

## Langkah 2 — Hubungkan Frontend ke URL Backend

1. Buka [`frontend/config.js`](../frontend/config.js), lalu isi dengan URL Backend dari Langkah 1 (akhiri dengan `/api`):
   ```js
   window.ATTENDIFY_API_URL = 'https://attendify-api-upnvj.onrender.com/api';
   ```
2. Commit dan push perubahan `frontend/config.js` ke GitHub.

---

## Langkah 3 — Deploy Frontend SPA di Vercel

1. Buka [https://vercel.com](https://vercel.com) → login dengan akun GitHub.
2. Klik **Add New... → Project** → pilih repositori `bayjp7/WebsiteSistemPresensiKaryawan`.
3. Pastikan konfigurasi build:
   - **Framework Preset**: `Other`
   - **Output Directory**: `frontend` (sudah otomatis terbaca dari [`vercel.json`](../vercel.json))
4. Klik **Deploy** → tunggu ±30 detik hingga dapat URL HTTPS (mis. `https://attendify-upnvj.vercel.app`).

---

## Langkah 4 — Verifikasi Akhir di Browser & HP

1. Buka link Vercel Anda (`https://...vercel.app`) di laptop/HP.
2. Login sebagai **Admin HRD** dan **Karyawan** → pastikan request API ke backend Render/Railway berhasil tanpa error CORS.
3. Izinkan akses **Location/GPS** di browser HP saat berada di **Fakultas Ilmu Komputer UPNVJ** → pastikan posisi Anda tampil akurat di **Peta Geofence Interaktif**.

---

### Catatan Keamanan
- File `backend/.env` sudah diabaikan oleh `.gitignore` dan **tidak boleh** di-commit ke GitHub (gunakan [`backend/.env.example`](../backend/.env.example) sebagai template).
- Jika ingin mencoba mode 1-Service tanpa Vercel di kemudian hari, cukup ubah `SERVE_FRONTEND=true` di dashboard Render.
