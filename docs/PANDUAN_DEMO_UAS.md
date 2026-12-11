# Panduan Demo & Presentasi UAS PBO — Attendify

Dokumen ini disusun sebagai panduan teknis bagi **seluruh 4 anggota kelompok** untuk menjalankan demonstrasi live, mempresentasikan arsitektur OOP & SOLID, serta menjawab pertanyaan penguji pada UAS Pemrograman Berorientasi Objek (INF124308).

---

## 1. Checklist Persiapan Sebelum Rekam / Demo Live

1. **Jalankan Backend OOP (Terminal 1)**:
   ```cmd
   cd c:\Users\ajiga\.gemini\antigravity\scratch\WebsiteSistemPresensiKaryawan\backend
   npm start
   ```
   Pastikan muncul: `Attendify OOP Server berjalan di http://localhost:4000`.
2. **Jalankan Automated Test (Opsional untuk pembuktian di awal demo)**:
   ```cmd
   cd c:\Users\ajiga\.gemini\antigravity\scratch\WebsiteSistemPresensiKaryawan\backend
   npm test
   ```
   Tunjukkan seluruh **18/18 unit & integration test lulus (0 gagal)**.
3. **Jalankan Frontend (Terminal 2)**:
   ```cmd
   cd c:\Users\ajiga\.gemini\antigravity\scratch\WebsiteSistemPresensiKaryawan
   python -m http.server 5500 --directory frontend
   ```
4. **Siapkan 2 Jendela Browser**:
   - **Browser 1 (Normal)**: `http://localhost:5500` → Login sebagai **Admin HRD**.
   - **Browser 2 (Incognito)**: `http://localhost:5500` → Login sebagai **Karyawan** (izinkan akses *Location/GPS* browser).

---

## 2. Alur Skenario Demo Program (± 8–10 Menit)

### Bagian A — Pengenalan Arsitektur & Keamanan Autentikasi (± 2 Menit)
1. Tampilkan halaman **Login Dual Portal** (`http://localhost:5500`):
   - Tunjukkan **Portal Role Guard**: coba masuk ke tab **Panel Admin HRD** memakai email Karyawan → sistem menolak dengan `403 Forbidden`.
   - Klik **`Lupa Kata Sandi?`** → tampilkan **Layar 09** (tautan pemulihan 15 menit & sinkronisasi Supabase Auth), lalu klik kembali ke Login.
2. Login ke **Portal Karyawan** di Browser 2 dan **Panel Admin HRD** di Browser 1.

### Bagian B — Demo Inti: Presensi GPS 3 Mode & Peta Geofence Interaktif (± 3 Menit)
1. **Mode 1 (`WFO Ketat`)**:
   - Di Panel HRD (`#/hrd/monitoring`), aktifkan **WFO Ketat**.
   - Di Dashboard Karyawan (`#/dashboard`), tunjukkan **Peta Geofence Interaktif (Leaflet Dark Mode)** berpusat di **Fakultas Ilmu Komputer UPNVJ** (`-6.316082, 106.7949605`), switch **`Peta | Radar`**, dan klik **Clock-In** saat berada di luar radius → sistem melempar custom exception **`DiluarRadiusGeofenceError`**.
2. **Mode 2 (`Hybrid — Konfirmasi HRD`)**:
   - Di Panel HRD, klik kartu **Hybrid (Konfirmasi HRD)**.
   - Di Dashboard Karyawan, klik **`↻ Sinkron HRD`** → panel otomatis berubah ke mode Hybrid dengan 3 opsi (*Di Kantor*, *Dinas Luar*, *Di Rumah*).
   - Pilih **Dinas Luar / Di Rumah**, isi alasan, lalu klik **Ajukan Konfirmasi ke HRD**. Tunjukkan bahwa sebelum HRD menyetujui, Clock-In di luar kantor masih ditolak.
   - Di Panel HRD, klik **`✓ Konfirmasi`** pada panel antrean Hybrid → kembali ke Karyawan, klik **`↻ Sinkron HRD`**, lalu klik **Clock-In** → **Berhasil dicatat!**
3. **Mode 3 (`WFH`)**:
   - Di Panel HRD, klik **WFH** → tunjukkan di Karyawan mode langsung berubah menjadi WFH bebas radius.
4. **Pengaturan Geofence Click-to-Pin (`#/hrd/settings`)**:
   - Ubah angka radius (mis. `15` → `100`) untuk menunjukkan lingkaran radius di peta membesar secara *live*, dan tunjukkan fitur klik peta untuk memindahkan koordinat kantor.

### Bagian C — Demo Polimorfisme Pengajuan, Pratinjau SKD & Laporan PDF Resmi (± 3 Menit)
1. Di Portal Karyawan (`#/leaves`):
   - Tunjukkan **Dropdown Tanggal (1–31 / Januari–Desember / Tahun)** & perhitungan otomatis **Total Durasi Kerja** + **Ringkasan Kuota Cuti**.
   - Tunjukkan validasi polimorfik: pilih **Sakit (Surat Dokter)** selama 2 hari tanpa file → sistem melempar **`LampiranSkdWajibError`**.
   - Ajukan **Cuti Tahunan** (tanggal ≥ H+3) → terkirim ke HRD.
2. Di Panel Admin HRD (`#/hrd/approvals`):
   - Klik chip lampiran (`📄 ...`) untuk menampilkan **Modal Pratinjau Lampiran Bukti & SKD** langsung di dalam HRD.
   - Klik **`✓ Setujui`** → kuota cuti karyawan otomatis terpotong via `Karyawan.kurangiKuotaCuti()`.
3. Di Panel Admin HRD (`#/hrd/reports`):
   - Pilih periode dengan dropdown Bulan/Tahun.
   - Klik **`📄 Unduh Laporan PDF`** → tampilkan **Modal Pratinjau Laporan Resmi PDF (A4)** berkop resmi **UPN "Veteran" Jakarta — Fakultas Ilmu Komputer** lengkap dengan tabel rekap, total, dan blok tanda tangan HRD.
   - Klik **`↓ Ekspor Excel`** → tunjukkan file CSV payroll terunduh.
4. Di Portal Karyawan (`#/profile`):
   - Tunjukkan daftar **Hak Akses Polimorfik (`getHakAkses()`)** dan form **Ubah Kata Sandi (Supabase Auth)**.

### Bagian D — Penjelasan Kode OOP & 5 Prinsip SOLID (± 2 Menit)
Tunjukkan langsung file kode di editor sesuai pemetaan di [`docs/CLASS_DIAGRAM.md`](./CLASS_DIAGRAM.md):
- **Abstract & Inheritance**: `Pengguna.js` → `Karyawan.js` / `AdminHRD.js`
- **Polymorphism & OCP**: `Pengajuan.js` → `SubPengajuan.js` (`validasiSyarat()` & `hitungDampakKuota()`)
- **Interface & ISP**: `interfaces/Contracts.js` (`Validatable`, `Reportable`, `Exportable`)
- **Collection (`Map`, `Set`, `Array`)**: `models/RekapLaporan.js` & `AuthService.js`
- **Relasi Composition, Aggregation, Association**: `GeofenceZona.js`, `Divisi.js`, `AdminHRD.js`
- **DIP & Unit Testing**: `backend/tests/oop_and_services.test.js` & `api_integration.test.js`

---

## 3. Pembagian Presentasi 4 Anggota Kelompok

*(Catatan Tata Tertib UAS: seluruh anggota wajib memahami seluruh bagian proyek meskipun memiliki fokus presentasi masing-masing).*

| Anggota Kelompok | NIM | Fokus Presentasi & Demo |
| :--- | :---: | :--- |
| **Muhammad Ainul Rafi** | `2510511147` | Analisis domain, Class Diagram, skema database Supabase, relasi OOP (Association/Aggregation/Composition), serta demo Rekapitulasi PDF Berkop Resmi, Excel Payroll & Modal Pratinjau SKD. |
| **Bayu Aji Prakoso** | `2510511140` | Arsitektur backend REST API OOP, sistem Presensi Real GPS 3 Mode (WFO/Hybrid/WFH + konfirmasi HRD), Peta Geofence Interaktif Leaflet, serta integrasi Supabase Auth & Lupa/Ubah Kata Sandi. |
| **Rafiansyah Salim Achmad** | `2510511157` | Desain antarmuka GUI 1:1 Figma (`BaseComponent`, `AppShell`, `DatePickerHelper`), validasi input frontend-backend, pemisahan event handler dari logika bisnis, dan manajemen rilis final. |
| **Rafli Alkautsar** | `2510511152` | Penjelasan 5 Prinsip SOLID (SRP, OCP, LSP, ISP, DIP) dengan contoh class nyata, Custom Exception Handling (`AppError`), Collection Framework (`Map`/`Set`/`Array`), dan demonstrasi 18 Automated Test. |

---

## 4. Contoh Pertanyaan Penguji (Q&A Cheat Sheet)

1. **Di mana letak Polymorphism yang benar-benar berjalan saat program dipakai?**
   - Saat karyawan mengirim form Cuti/Sakit/Izin/Koreksi, `LeaveService.#createPengajuanModel()` menginstansiasi subclass yang sesuai (`CutiTahunan`, `IzinSakitSKD`, `IzinKhusus`, `KoreksiPresensi`), lalu mengeksekusi `model.validasiSyarat()` dan `pengajuan.hitungDampakKuota()` secara dinamis (*dynamic dispatch*) tanpa `if/else` logika validasi di controller.
2. **Apa bukti nyata Composition vs Aggregation di kode?**
   - **Composition**: `PengaturanSistem` membuat `new GeofenceZona(...)` di dalam constructor-nya sendiri (`#zonaUtama`).
   - **Aggregation**: `DivisionService` membuat objek `Karyawan` secara terpisah lalu memasukkannya ke `Divisi` lewat `divisiModel.tambahAnggota(karyawan)`.
3. **Kenapa event handler GUI tidak memuat logika bisnis?**
   - Di semua halaman frontend (`extends BaseComponent`), `bindEvents()` hanya menangkap input DOM dan memanggil `ApiClient`. Seluruh aturan bisnis (kalkulasi Haversine, validasi 3 mode WFO/Hybrid/WFH, aturan cuti H-3, wajib SKD > 1 hari, pemotongan kuota) berada sepenuhnya di layer OOP Model & Service di backend.
4. **Bagaimana JavaScript menerapkan Interface & Abstract Class tanpa keyword `interface`/`abstract`?**
   - **Abstract Class**: menggunakan pengecekan `if (new.target === Pengguna) throw new TypeError(...)` pada constructor serta melempar `Error` pada abstract method yang belum di-override.
   - **Interface**: didefinisikan sebagai kontrak array method di `Contracts.js` dan diverifikasi saat instansiasi via `assertImplements(this, Contract, 'NamaInterface')`.
