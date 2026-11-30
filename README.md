# Attendify — Sistem Presensi Karyawan Berbasis Geofencing GPS (Fullstack OOP)

Proyek **UAS Pemrograman Berorientasi Objek (PBO)** — Implementasi website presensi modern fullstack berbasis desain Figma **Attendify** (15 Layar interaktif, Design Tokens, & Pure OOP Architecture).

* **Branch Aktif**: `feat/fullstack1.0-presensi-gps` *(Melanjutkan fondasi dari `feat/langkah-1-fondasi`)*
* **Frontend**: HTML5, Vanilla CSS3 (Figma Design Tokens & Fluid CSS Layout), Vanilla JavaScript ES6+ Modules (OOP Component & Page Controller Architecture)
* **Backend**: Node.js & Express (Pure JavaScript ES6+ OOP: Controller, Service, Repository, Domain Models, Custom Exceptions, Geofencing Formula)
* **Database & BaaS**: Supabase PostgreSQL (DDL Relasional, Geofence Config, RLS, Grants, Trigger, View Rekap)
* **Testing**: Automated Unit & OOP Validation Test Suite (100% Pass)

---

## Fitur Utama pada Branch `feat/fullstack1.0-presensi-gps`

### 1. Sistem Presensi GPS 3 Mode Dinamis
Sistem presensi mendukung 3 mode kerja yang dikontrol langsung oleh Admin HRD dan terintegrasi otomatis ke portal presensi Karyawan:
1. **WFO (Work From Office - Ketat)**:
   - Presensi wajib berada di dalam area geofence kantor resmi.
   - Lokasi default kantor: **Fakultas Ilmu Komputer UPN Veteran Jakarta (UPNVJ)** pada koordinat `-6.316082, 106.7949605` dengan radius batas toleransi 50 meter.
   - Presensi di luar radius akan ditolak otomatis oleh sistem backend.
2. **Hybrid (Fleksibel & Terverifikasi)**:
   - Karyawan memilih opsi lokasi saat presensi: **Di Kantor**, **Dinas Luar**, atau **Di Rumah**.
   - **Di Kantor**: Validasi geofencing kantor berlaku seperti biasa tanpa memerlukan perizinan tambahan.
   - **Dinas Luar & Di Rumah**: Presensi di luar kantor menggunakan GPS perangkat **hanya diterima jika izin telah dikonfirmasi/disetujui (Approved) oleh Admin HRD** pada panel approval. Jika belum disetujui, presensi akan ditolak dengan notifikasi khusus.
3. **WFH (Work From Home - Bebas)**:
   - Karyawan dapat melakukan presensi dari mana saja menggunakan koordinat GPS perangkat terkini tanpa batasan jarak geofence kantor.

### 2. Sumber GPS Perangkat Asli (*Real Geolocation*)
- Menggunakan API bawaan peramban `navigator.geolocation.getCurrentPosition` dengan opsi akurasi tinggi (`enableHighAccuracy: true`).
- Menghapus simulasi mock GPS buatan; koordinat presensi mencerminkan posisi fisik perangkat pengguna yang sebenarnya.

### 3. Tampilan Login Dual Portal Figma 1:1
- Desain login presisi sesuai Figma: latar gradien hijau khas Attendify, ornamen lingkaran hitam tumpang tindih (*overlapping circles*) di sudut kiri bawah, dan kartu akses ganda (*dual access portal*).
- Pilihan instan antara **Portal Karyawan** dan **Panel Admin HRD** lengkap dengan *credential quick-fill* untuk kemudahan pengujian.

---

## Struktur Direktori Proyek

```text
WebsiteSistemPresensiKaryawan/
├── README.md
├── docs/
│   └── CLASS_DIAGRAM.md          # Pemetaan Class Diagram & seluruh konsep PBO (P2–P13)
├── supabase/
│   ├── 01_schema.sql             # DDL tabel relasional, index, view rekap, dan RLS
│   ├── 02_seed.sql               # Seed data 5 divisi, akun Karyawan & HRD, log presensi & cuti
│   └── 03_grants.sql             # Hak akses tabel untuk role Supabase (anon, authenticated, service_role)
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                # Entry point server Express & error handling middleware
│   │   ├── config/               # SupabaseClient wrapper (Singleton & Encapsulation)
│   │   ├── exceptions/           # Custom Exceptions PBO (AppException, ValidationException, dsb.)
│   │   ├── interfaces/           # Kontrak interface (IEntity, IRepository)
│   │   ├── models/               # Domain Models PBO (Pengguna, Karyawan, AdminHRD, Presensi, GeofenceZona, dsb.)
│   │   ├── repositories/         # Layer akses data PostgreSQL (Employee, Attendance, LeaveRequest, dsb.)
│   │   ├── services/             # Business Logic (AttendanceService, GeofenceService, LeaveService, dsb.)
│   │   ├── controllers/          # Handler HTTP REST API
│   │   └── routes/               # Definisi endpoint API
│   └── tests/
│       └── oop_and_services.test.js # Test suite otomatis validasi OOP & kalkulasi geofencing
└── frontend/
    ├── index.html                # Entry point Single Page Application (SPA)
    ├── css/
    │   ├── tokens.css            # Variabel warna, tipografi, dan elevation dari Figma Design Tokens
    │   └── layout.css            # Layout shell Left_Dock, topbar, modal dialog, dan responsivitas
    └── src/
        └── js/
            ├── core/             # ApiClient, Toast notification, Modal manager, Formatters
            ├── components/       # BaseComponent (Abstract Class UI)
            └── pages/            # Page Controller per tampilan:
                ├── LoginPage.js              # Layar 01 - Login Dual Portal Attendify
                ├── EmployeeDashboardPage.js  # Layar 02 - Dashboard Karyawan (3 Mode Presensi GPS)
                ├── EmployeeHistoryPage.js    # Layar 03 - Riwayat Presensi & Log Jam Kerja
                ├── LeaveRequestPage.js       # Layar 04 - Pengajuan Cuti & Izin
                ├── CorrectionPage.js         # Layar 05 - Form Pengajuan Koreksi Presensi
                ├── ProfilePage.js            # Layar 06 - Profil Karyawan & Kuota Cuti
                ├── HrdDashboardPage.js       # Layar 07 - Dashboard Monitoring HRD & Switch Mode Kerja
                ├── EmployeesPage.js          # Layar 08 - Master Data Karyawan
                ├── ApprovalsPage.js          # Layar 09 - Verifikasi Persetujuan Izin & Dinas Hybrid
                ├── DivisionsPage.js          # Layar 10 - Manajemen Divisi Perusahaan
                ├── ReportsPage.js            # Layar 11 - Rekapitulasi Laporan Presensi
                └── SettingsPage.js           # Layar 12 - Pengaturan Geofence GPS Kantor
```

---

## Panduan Menjalankan Sistem

### 1. Setup Database Supabase
1. Buka project Anda di dashboard Supabase, masuk ke menu **SQL Editor**.
2. Jalankan berkas secara berurutan:
   - `supabase/01_schema.sql` (Membuat tabel, relasi, view, dan trigger)
   - `supabase/02_seed.sql` (Memasukkan data divisi, akun SDM, dan konfigurasi kantor FIK UPNVJ)
   - `supabase/03_grants.sql` (Mengatur izin akses query database)

### 2. Setup & Menjalankan Backend (Node.js)
1. Buka terminal dan masuk ke folder `backend`:
   ```bash
   cd backend
   ```
2. Pastikan file `.env` sudah terkonfigurasi dengan URL dan Key Supabase:
   ```env
   PORT=4000
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key-anda>
   ```
3. Pasang dependensi dan jalankan server:
   ```bash
   npm install
   npm start
   ```
   *Server backend akan aktif di `http://localhost:4000`.*

4. *(Opsional)* Jalankan automated test untuk memverifikasi kalkulasi Haversine dan logika OOP:
   ```bash
   npm test
   ```

### 3. Menjalankan Frontend
Jalankan static server untuk folder `frontend` (misalnya menggunakan Python atau ekstensi Live Server):
```bash
# Dari root proyek:
python -m http.server 5500 --directory frontend
```
*Aplikasi frontend dapat diakses melalui browser di `http://localhost:5500`.*

---

## Kredensial Akun untuk Pengujian

| Peran | NIP | Email | Kata Sandi | Portal Akses |
| :--- | :--- | :--- | :--- | :--- |
| **Karyawan** | `2510511163` | `rafiansyah@attendify.id` | `password123` | Portal Karyawan |
| **Admin HRD** | `1988041201` | `sinta.hrd@attendify.id` | `password123` | Panel Admin HRD |

---

## Roadmap Pengembangan (Alur Branch Git)

Peta alur pengerjaan cabang (branch) Git dari tahap awal hingga proyek **Attendify** selesai penuh dan siap presentasi/penilaian UAS:

| No | Nama Branch | Fokus Pengerjaan & Ruang Lingkup | Status |
| :---: | :--- | :--- | :---: |
| **0** | `main` | Branch utama produksi / rilis stabil final | Aktif |
| **1** | `feat/langkah-1-fondasi` | DDL Schema Supabase, Relasi OOP, Class Diagram, dan Scaffold Proyek | Selesai |
| **2** | `feat/fullstack1.0-presensi-gps` | Backend REST API OOP, UI Figma 1:1 (Login), Presensi Real GPS 3 Mode (WFO/Hybrid/WFH), Koordinat FIK UPNVJ, Integrasi Konfirmasi HRD | **Selesai (Aktif)** |
| **3** | `style/figma-ui-polishing` | Menyamakan seluruh 15 layar (Dashboard Karyawan, Riwayat, Cuti/SKD, Koreksi, Monitoring HRD, Data Karyawan, Approval, Divisi, Rekap, Pengaturan) agar **persis 1:1 dengan desain Figma** seperti halaman Login. | Mendatang |
| **4** | `feat/peta-geofence-interaktif` | Menambahkan visualisasi peta interaktif (Leaflet / OpenStreetMap) yang menampilkan lingkaran radius kantor **Fakultas Ilmu Komputer UPNVJ** dan titik lokasi GPS perangkat karyawan secara realtime. | Mendatang |
| **5** | `feat/biometric-face-recognition` | Integrasi verifikasi wajah biometrik / swafoto (*selfie attendance*) saat presensi masuk & keluar. | Mendatang |
| **6** | `feat/auth-supabase-akun` | Menghubungkan pembuatan karyawan baru langsung ke **Supabase Auth (`auth.users`)**, fitur **Ubah Kata Sandi / Lupa Kata Sandi**, serta penyempurnaan keamanan sesi & validasi role. | Mendatang |
| **7** | `feat/laporan-pdf-dan-lampiran` | Penyempurnaan **Rekapitulasi & Ekspor** (kop resmi & format cetak PDF rapi, ekspor Excel/CSV siap payroll) serta pratinjau dokumen SKD (PDF/gambar) langsung di modal HRD. | Mendatang |
| **8** | `test/integrasi-dan-dokumentasi` | Penambahan automated test untuk seluruh endpoint & skenario PBO, pemutakhiran `README.md` & `CLASS_DIAGRAM.md` sesuai kode final, serta dokumentasi panduan demo UAS. | Mendatang |
| **9** | `chore/deploy-production` | *(Opsional)* Setup deployment online (Frontend di Vercel/Netlify + Backend di Render/Railway + Supabase Cloud) jika aplikasi ingin diakses via tautan publik. | Mendatang |
| **Final** | `release/v1.0-final` *(Merge ke `main`)* | Menggabungkan seluruh branch yang telah diuji melalui **Pull Request (PR)** di GitHub ke branch `main` sebagai rilis final (`v1.0.0`). | Rencana Final |

---

### Tips Alur Kolaborasi Kelompok di GitHub
- Setiap kali ingin mengerjakan fitur baru, buat branch baru berpijak dari branch terakhir yang stabil:
  ```bash
  git checkout feat/fullstack1.0-presensi-gps
  git checkout -b <nama-branch-baru>
  ```
- **Pembagian Tugas Tim**: Branch urutan 3 sampai 7 dapat dibagi antar-anggota kelompok (misalnya anggota A mengerjakan `style/figma-ui-polishing`, anggota B mengerjakan `feat/peta-geofence-interaktif`, anggota C mengerjakan `feat/auth-supabase-akun`).
- Setelah selesai, push branch masing-masing ke GitHub dan buat **Pull Request (PR)** ke `main` agar rekam jejak kontribusi setiap anggota tercatat transparan di GitHub.
