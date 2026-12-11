# Attendify — Sistem Presensi Karyawan Berbasis Geofencing GPS (Fullstack OOP)

Proyek **UAS Pemrograman Berorientasi Objek (PBO)** — Implementasi website presensi modern fullstack berbasis desain Figma **Attendify** (15 Layar interaktif, Design Tokens, & Pure OOP Architecture).

* **Branch Aktif**: `chore/deploy-production` *(Melanjutkan dari `test/integrasi-dan-dokumentasi`)*
* **Frontend**: HTML5, Vanilla CSS3 (Figma Design Tokens & Fluid CSS Layout), Vanilla JavaScript ES6+ Modules (OOP Component & Page Controller Architecture)
* **Backend**: Node.js & Express (Pure JavaScript ES6+ OOP: Controller, Service, Repository, Domain Models, Custom Exceptions, Geofencing Formula)
* **Database & BaaS**: Supabase PostgreSQL (DDL Relasional, Geofence Config, RLS, Grants, Trigger, View Rekap) & Supabase Auth
* **Testing**: 18/18 Automated Unit & API Integration Tests (100% Pass)

---

## Fitur Utama pada Branch `feat/laporan-pdf-dan-lampiran`

Melanjutkan seluruh fungsionalitas & tampilan dari `feat/auth-supabase-akun` dengan penyempurnaan dokumen laporan resmi A4, ekspor payroll, dan pratinjau lampiran SKD langsung di HRD:

### 1. Laporan PDF Berkop Resmi (A4), Excel Payroll & Modal Pratinjau SKD
- **Pratinjau & Cetak Laporan Resmi PDF A4 (`ReportDocumentBuilder`)**: Klik `Unduh Laporan PDF` pada halaman Rekapitulasi (`#/hrd/reports`) membuka modal pratinjau lembaran putih resmi berkop instansi **UPN "Veteran" Jakarta — Fakultas Ilmu Komputer (Attendify HRIS)**, ringkasan KPI 4 kotak, tabel rekapitulasi + baris total/rata-rata, blok tanda tangan pengesahan HRD aktif, dan tombol cetak bebas popup blocker via *hidden print iframe*.
- **Ekspor Excel/CSV Siap Payroll (UTF-8 BOM)**: Kolom lengkap (No, NIP, Nama, Divisi, Hadir, Terlambat, Izin/SKD, Total Jam, Persentase, Kategori Disiplin) + baris ringkasan `TOTAL / RATA-RATA` dengan UTF-8 BOM agar langsung rapi saat dibuka di Microsoft Excel.
- **Pratinjau Lampiran Bukti & SKD di Modal HRD (`#/hrd/approvals`)**: Klik chip lampiran membuka pratinjau gambar/PDF langsung di dalam modal HRD (mendukung signed URL Supabase Storage & kartu metadata untuk data seed) dilengkapi tombol pintasan **Setujui / Tolak Pengajuan**.

### 2. Integrasi Supabase Auth (`auth.users`), Lupa/Ubah Kata Sandi & Keamanan Sesi (Dipertahankan)
- **Sinkronisasi Otomatis Akun Karyawan ke Supabase Auth**: Pembuatan karyawan baru oleh HRD (`POST /api/employees`) otomatis membuat akun di `auth.users` dan menyimpan `auth_user_id` di tabel `employees`. Admin HRD juga dapat mereset kata sandi karyawan langsung dari modal **Detail Data Karyawan** (`POST /api/employees/:id/reset-password`).
- **Layar 09 — Lupa Kata Sandi / Reset Password (`#/forgot-password`)**: Tampilan 1:1 Figma dengan alur 2 langkah aman: penerbitan token pemulihan HMAC-SHA256 berlaku **15 menit** (`POST /api/auth/forgot-password`), lalu pembuatan kata sandi baru **single-use** yang langsung tersinkron ke Supabase Auth (`POST /api/auth/reset-password`).
- **Ubah Kata Sandi Mandiri di Profil (`#/profile`)**: Karyawan & HRD dapat memperbarui kata sandi dengan verifikasi sandi lama (`POST /api/auth/change-password`) serta memantau badge status koneksi **Supabase Auth**.
- **Portal Role Guard & Logout Token Revocation**: Akun Karyawan otomatis ditolak (`403 Forbidden`) saat mencoba login via tab Panel Admin HRD; sesi logout mencabut token di server menggunakan OOP `Set` (`POST /api/auth/logout`); opsi *Ingat sesi perangkat ini* memisahkan penyimpanan `localStorage` (24 jam) vs `sessionStorage` (4 jam).

### 3. Peta Geofence Interaktif (Leaflet.js + OpenStreetMap Dark Mode — Dipertahankan)
- **Komponen OOP `GeofenceMapComponent extends BaseComponent`**: Memisahkan tanggung jawab visualisasi peta dengan enkapsulasi private fields (`#map`, `#officeMarker`, `#geofenceCircle`, `#userMarker`, `#distanceLine`, `#employeeMarkers`) tanpa memerlukan API key berbayar.
- **Dashboard Karyawan (`#/dashboard`)**: Peta nyata lokasi kantor **Fakultas Ilmu Komputer UPNVJ** (`-6.316082, 106.7949605`) dengan lingkaran radius geofence hijau lime, pin GPS perangkat real-time + lingkaran akurasi + garis jarak, tombol **Fokus Kantor / Lokasi Saya**, dan switch **`Peta | Radar`**.
- **Monitoring Presensi HRD (`#/hrd/monitoring`)**: Peta geofence kantor lengkap dengan **multi-marker posisi presensi karyawan** (hijau = WFO Valid, oranye = Terlambat, biru = Dinas Luar) beserta popup detail Nama/NIP/Jam Clock-In/Jarak dan switch **`Peta | Radar`**.
- **Pengaturan Sistem & Geofence (`#/hrd/settings`)**: Fitur **Click-to-Pin & Drag Marker** untuk memindahkan titik koordinat kantor secara visual di peta, pratinjau lingkaran radius secara *live*, dan tombol **`Reset ke FIK UPNVJ`**.

### 4. Polishing UI/UX 1:1 Figma & Pemilih Tanggal Dropdown (Dipertahankan)
- **AppShell & Navigasi Left Dock**: Logo bulat lime `A`, tombol ikon rounded dengan active border lime, tooltip bersih tanpa label angka layar, serta Topbar 2 tingkat (baris breadcrumb + status live pill + avatar bulat lime, diikuti baris judul uppercase & tombol aksi kontekstual).
- **Dashboard Karyawan & Radar Geofencing SVG**: Tata letak 2 kolom asimetris dengan jam digital real-time besar, 3 mode presensi sinkron HRD (`WFO`, `Hybrid`, `WFH`), radar geofencing SVG konsentris berbasis jarak Haversine nyata, 4 KPI card ber-badge, dan tabel *floating-row* riwayat 5 hari terakhir.
- **Form Pengajuan Cuti/SKD, Koreksi & Pengaturan HRD**: Layout 2 kolom dengan kartu kategori radio interaktif, kotak durasi/lembur berbingkai lime, serta sidebar kanan dengan *segmented progress bar* 3 warna dan kartu ketentuan SOP.
- **Panel Admin HRD & Modal Interaktif**: Monitoring HRD (Kehadiran per Divisi, Radar Geofence Kantor, Stream Log + Modal Detail GPS), Data Karyawan + Modal Tambah/Edit, Persetujuan Izin & Cuti, Rekapitulasi Laporan ber-progress bar, dan Manajemen Divisi + Modal Tambah/Edit.
- **Pemilih Tanggal Dropdown (`DatePickerHelper`)**: Seluruh input tanggal dan bulan di seluruh form & filter kini menggunakan dropdown **Tanggal (1–31)**, **Bulan (Januari–Desember)**, dan **Tahun** (tanpa mengetik manual), dengan penyesuaian otomatis jumlah hari per bulan.
- **Switch Portal Login Bersih**: Tombol beralih portal di halaman Login (`Masuk sebagai Admin HRD →` / `Masuk sebagai Karyawan →`) bebas nama akun hardcode dan langsung mengarahkan ke form login portal tujuan.

### 5. Sistem Presensi GPS 3 Mode Dinamis (Dipertahankan)
Sistem presensi mendukung 3 mode kerja yang dikontrol langsung oleh Admin HRD dan terintegrasi otomatis ke portal presensi Karyawan:
1. **WFO (Work From Office - Ketat)**:
   - Presensi wajib berada di dalam area geofence kantor resmi **Fakultas Ilmu Komputer UPN Veteran Jakarta (UPNVJ)** pada koordinat `-6.316082, 106.7949605`.
   - Presensi di luar radius akan ditolak otomatis oleh sistem backend.
2. **Hybrid (Fleksibel & Terverifikasi)**:
   - Karyawan memilih opsi lokasi saat presensi: **Di Kantor**, **Dinas Luar**, atau **Di Rumah**.
   - **Di Kantor**: Validasi geofencing kantor berlaku tanpa memerlukan perizinan tambahan.
   - **Dinas Luar & Di Rumah**: Presensi di luar kantor menggunakan GPS perangkat **hanya diterima jika izin telah dikonfirmasi/disetujui (Approved) oleh Admin HRD** pada panel monitoring/approval.
3. **WFH (Work From Home - Bebas)**:
   - Karyawan dapat melakukan presensi dari mana saja menggunakan koordinat GPS perangkat terkini (`navigator.geolocation`) tanpa batasan jarak geofence kantor.

---

## Struktur Direktori Proyek

```text
WebsiteSistemPresensiKaryawan/
├── README.md
├── render.yaml                   # Blueprint deploy 1-Service HTTPS di Render (Frontend + Backend)
├── vercel.json                   # Konfigurasi deploy statis Frontend di Vercel
├── docs/
│   ├── CLASS_DIAGRAM.md          # Class Diagram, Tabel State/Behavior/Responsibility, 5 Prinsip SOLID & Pemetaan PBO
│   ├── PANDUAN_DEMO_UAS.md       # Skenario Demo Live UAS, Pembagian Presentasi 4 Anggota & Q&A Penguji
│   └── DEPLOY_GUIDE.md           # Panduan Deployment Online HTTPS (Render & Vercel + Supabase Cloud)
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
│       ├── oop_and_services.test.js # Unit test model OOP, geofencing, 3 mode HRD, Supabase Auth & laporan
│       └── api_integration.test.js  # Integration test Division, Config, Report, Leave & seluruh HTTP API Guards
└── frontend/
    ├── index.html                # Entry point Single Page Application (SPA)
    ├── config.js                 # Konfigurasi URL API produksi (auto-detect lokal & HTTPS)
    ├── css/
    │   ├── tokens.css            # Variabel warna, tipografi, dan elevation dari Figma Design Tokens
    │   └── layout.css            # Layout shell Left_Dock, topbar, modal dialog, dan responsivitas
    └── src/
        └── js/
            ├── core/             # ApiClient, Toast notification, Modal manager, Formatters
            ├── components/       # BaseComponent, AppShell, Modal, Toast, DatePickerHelper, GeofenceMapComponent, ReportDocumentBuilder
            └── pages/            # Page Controller per tampilan:
                ├── LoginPage.js              # Layar 01 - Login Dual Portal Attendify
                ├── ForgotPasswordPage.js     # Layar 09 - Lupa Kata Sandi / Reset Password (15 Menit)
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

## Roadmap Pengembangan (Alur Branch Git)

Peta alur pengerjaan cabang (branch) Git dari tahap awal hingga proyek **Attendify** selesai penuh dan siap presentasi/penilaian UAS:

| No | Nama Branch | Fokus Pengerjaan & Ruang Lingkup | Status |
| :---: | :--- | :--- | :---: |
| **0** | `main` | Branch utama produksi / rilis stabil final | Aktif |
| **1** | `feat/langkah-1-fondasi` | DDL Schema Supabase, Relasi OOP, Class Diagram, dan Scaffold Proyek | Selesai |
| **2** | `feat/fullstack1.0-presensi-gps` | Backend REST API OOP, UI Figma 1:1 (Login), Presensi Real GPS 3 Mode (WFO/Hybrid/WFH), Koordinat FIK UPNVJ, Integrasi Konfirmasi HRD | Selesai |
| **3** | `style/figma-ui-polishing` | Menyamakan seluruh 15 layar (Dashboard Karyawan, Riwayat, Cuti/SKD, Koreksi, Monitoring HRD, Data Karyawan, Approval, Divisi, Rekap, Pengaturan) agar **persis 1:1 dengan desain Figma** + Dropdown Pemilih Tanggal. | Selesai |
| **4** | `feat/peta-geofence-interaktif` | Menambahkan visualisasi peta interaktif (Leaflet / OpenStreetMap Dark Mode) yang menampilkan lingkaran radius kantor **Fakultas Ilmu Komputer UPNVJ**, titik GPS perangkat karyawan, multi-marker monitoring HRD, dan *Click-to-Pin* pengaturan geofence. | Selesai |
| **5** | `feat/auth-supabase-akun` | Menghubungkan pembuatan karyawan baru langsung ke **Supabase Auth (`auth.users`)**, fitur **Lupa Kata Sandi (Layar 09) & Ubah Kata Sandi**, serta penyempurnaan keamanan sesi (Portal Role Guard & Logout Token Revocation). | Selesai |
| **6** | `feat/laporan-pdf-dan-lampiran` | Penyempurnaan **Rekapitulasi & Ekspor** (pratinjau & cetak PDF A4 berkop resmi FIK UPNVJ + tanda tangan HRD, ekspor Excel/CSV siap payroll UTF-8 BOM) serta pratinjau dokumen SKD (PDF/gambar) langsung di modal HRD. | Selesai |
| **7** | `test/integrasi-dan-dokumentasi` | Penambahan 18 automated unit & integration test (seluruh service & HTTP API guards), pemutakhiran `CLASS_DIAGRAM.md` (tabel State/Behavior/Responsibility & 5 prinsip SOLID), `README.md`, serta `PANDUAN_DEMO_UAS.md`. | Selesai |
| **8** | `chore/deploy-production` | Setup deployment produksi HTTPS (`render.yaml`, `vercel.json`, `backend/.env.example`, `frontend/config.js`, dukungan CORS wildcard, security headers, mode `SERVE_FRONTEND`, & `docs/DEPLOY_GUIDE.md`). | **Selesai (Aktif)** |
| **Final** | `release/v1.0-final` *(Merge ke `main`)* | Menggabungkan seluruh branch yang telah diuji melalui **Pull Request (PR)** di GitHub ke branch `main` sebagai rilis final (`v1.0.0`). | Rencana Final |

---

### Alur Kolaborasi Kelompok di GitHub

Meskipun di dalam repositori terdapat 4 *collaborator*, kelompok memutuskan proses pengembangan dan penulisan kode dilakukan secara terpusat pada satu perangkat (*device* milik Bayu Aji Prakoso) melalui repositori GitHub [`bayjp7/WebsiteSistemPresensiKaryawan`](https://github.com/bayjp7/WebsiteSistemPresensiKaryawan).

Untuk menjaga kerapian riwayat *commit* dan kontribusi tugas UAS, pengerjaan fitur tetap dipisah ke dalam *branch* masing-masing sesuai pembagian tanggung jawab anggota kelompok berikut:

| Anggota Kelompok | NIM | Alokasi Nomor Fitur / Branch | Fokus Tanggung Jawab |
| :--- | :---: | :---: | :--- |
| **Bayu Aji Prakoso** | `2510511140` | **2, 4, & 5** | • `feat/fullstack1.0-presensi-gps`<br>• `feat/peta-geofence-interaktif`<br>• `feat/auth-supabase-akun` |
| **Rafiansyah Salim Achmad** | `2510511157` | **3 & Final** | • `style/figma-ui-polishing`<br>• `release/v1.0-final` *(Merge ke `main` & rilis UAS)* |
| **Muhammad Ainul Rafi** | `2510511147` | **1 & 6** | • `feat/langkah-1-fondasi`<br>• `feat/laporan-pdf-dan-lampiran` |
| **Rafli Alkautsar** | `2510511152` | **7 & 8** | • `test/integrasi-dan-dokumentasi`<br>• `chore/deploy-production` *(Opsional)* |

#### Alur Kerja Pembuatan Branch di Perangkat:
1. Sebelum mengerjakan fitur baru, pastikan berada di branch stabil terakhir lalu buat branch baru sesuai alokasi fitur:
   ```bash
   git checkout chore/deploy-production
   git checkout -b <nama-branch-fitur>
   ```
2. Setelah fitur selesai dan diuji, commit perubahan dan push branch ke GitHub:
   ```bash
   git add .
   git commit -m "feat/style/test: pesan commit fitur"
   git push -u origin <nama-branch-fitur>
   ```
3. Lakukan penggabungan berkala melalui *Pull Request (PR)* di GitHub menuju branch `main`.
