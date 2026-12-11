# Analisis, Perancangan OOP, Class Diagram & Prinsip SOLID — Attendify

Dokumen ini memuat dokumentasi teknis lengkap perancangan berorientasi objek (**Pemrograman Berorientasi Objek / PBO**) proyek **Attendify — Sistem Presensi Karyawan Berbasis Geofencing GPS** untuk memenuhi seluruh capaian pembelajaran UAS PBO (Sub-CPMK 1 s.d. 8, Pertemuan 1 s.d. 16).

---

## 1. Class Diagram Sistem (Backend Domain & Frontend OOP)

```mermaid
classDiagram
    direction TB

    %% P10: Interfaces (ISP - Interface Segregation Principle)
    class Validatable {
        <<interface>>
        +validasiSyarat()* boolean
    }
    class Reportable {
        <<interface>>
        +cetakRingkasan()* object
    }
    class Exportable {
        <<interface>>
        +exportToExcel()* object
        +exportToPDF(meta)* object
    }

    %% P9: Abstract Class Pengguna + P4: Encapsulation + P5: Inheritance
    class Pengguna {
        <<abstract>>
        -String #id
        -String #nip
        -String #nama
        -String #email
        +static int totalPenggunaAktif
        +getNip() String
        +getNama() String
        +getEmail() String
        +getHakAkses()* String[]
        +toJSON() object
    }

    class Karyawan {
        -String #jabatan
        -String #tipeIkatan
        -int #kuotaCuti
        -String #statusAkun
        +getKuotaCuti() int
        +setKuotaCuti(int kuota) void
        +kurangiKuotaCuti(int hari) void
        +clockIn(Presensi p, PengaturanSistem cfg) Presensi
        +ajukanPermohonan(Pengajuan p) Pengajuan
        +getHakAkses() String[]
    }

    class AdminHRD {
        -String #levelAdmin
        +verifikasiPresensi(Presensi p, String keputusan, String catatan) void
        +prosesApproval(Pengajuan p, boolean setujui, String catatan) void
        +getHakAkses() String[]
    }

    Pengguna <|-- Karyawan : extends (IS-A)
    Pengguna <|-- AdminHRD : extends (IS-A)

    %% P9 + P7: Abstract Pengajuan & Polymorphism (OCP & LSP)
    class Pengajuan {
        <<abstract>>
        -String #id
        -String #employeeId
        -String #alasan
        -int #durasiHari
        -String #status
        -String #catatanApproval
        +validasiSyarat()* boolean
        +hitungDampakKuota()* int
        +setStatus(String status, String catatan) void
        +getRingkasan() object
    }

    class CutiTahunan {
        -int #minHariH
        -int #sisaKuotaSaatIni
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    class IzinSakitSKD {
        -String #lampiranUrl
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    class IzinKhusus {
        -int #maksDurasiHari
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    class KoreksiPresensi {
        -String #jamAktual
        -double #jamLembur
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    Pengajuan <|-- CutiTahunan : extends
    Pengajuan <|-- IzinSakitSKD : extends
    Pengajuan <|-- IzinKhusus : extends
    Pengajuan <|-- KoreksiPresensi : extends
    Validatable <|.. Pengajuan : implements

    %% P13: Aggregation (Divisi HAS-A Karyawan)
    class Divisi {
        -String #kode
        -String #nama
        -int #kapasitasKursi
        -Array~Karyawan~ #anggota
        +tambahAnggota(Karyawan k) void
        +getPersentaseTerisi() number
        +cetakRingkasan() object
    }
    Divisi o-- Karyawan : Aggregation (Karyawan tetap ada jika Divisi dihapus)
    Reportable <|.. Divisi : implements

    %% P13: Composition (PengaturanSistem memiliki GeofenceZona)
    class PengaturanSistem {
        -GeofenceZona #zonaUtama
        -String #kebijakan
        +cekDalamRadius(double lat, double lng) object
        +evaluasiLokasi(double lat, double lng, boolean isMock) object
    }
    class GeofenceZona {
        -String #namaLokasi
        -double #kantorLat
        -double #kantorLng
        -double #radiusMeter
        +hitungJarakHaversine(double lat, double lng) number
        +cekDalamRadius(double lat, double lng) object
    }
    PengaturanSistem *-- GeofenceZona : Composition (lifecycle terikat constructor)

    %% P13: Association (Karyawan & AdminHRD berinteraksi dengan Presensi)
    class Presensi {
        -String #kodeSesi
        -String #status
        -double #jarakMeter
        -Date #clockIn
        -Date #clockOut
        +static int totalLogHariIni
        +catatMasuk(double jarak, double batas) void
        +catatPulang() void
        +setStatusVerifikasi(String status, String catatan) void
    }
    Karyawan ..> Presensi : Association
    AdminHRD ..> Presensi : Association (verifikasiPresensi)

    %% P10 + P12: RekapLaporan (Multiple Interface + Collection Map/Set/Array)
    class RekapLaporan {
        -String #periode
        -int #hariKerjaEfektif
        -Map~String, Divisi~ #petaDivisi
        -Set~String~ #nipTerdaftar
        -Array #barisRekap
        +daftarkanDivisi(Divisi d) void
        +tambahBaris(object entri) void
        +exportToExcel() object
        +exportToPDF(object meta) object
        +cetakRingkasan() object
    }
    Exportable <|.. RekapLaporan : implements
    Reportable <|.. RekapLaporan : implements

    %% P9 Frontend Abstract UI Component
    class BaseComponent {
        <<abstract>>
        -Element #container
        +mount(object data) void
        +render(object data)* String
        +bindEvents() void
    }
    class GeofenceMapComponent {
        -Object #map
        -Object #geofenceCircle
        -Object #officeMarker
        -Array #employeeMarkers
        +updateOfficePoint(double lat, double lng, double rad) void
        +updateRadius(double rad) void
        +focusOffice() void
        +focusUser() void
        +destroy() void
    }
    BaseComponent <|-- GeofenceMapComponent : extends
```

---

## 2. Identifikasi Class Domain: State, Behavior & Responsibility (Soal 1a)

Proyek Attendify mengimplementasikan **15+ class domain & komponen inti** (melebihi syarat minimal 6 class domain):

| No | Nama Class | Kategori / Relasi | State (Atribut Private `#`) | Behavior (Method Utama) | Responsibility (Tanggung Jawab) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **`Pengguna`** | Abstract Class | `#id`, `#nip`, `#nama`, `#email`, `static totalPenggunaAktif` | `getNip()`, `getNama()`, `getEmail()`, `abstract getHakAkses()`, `toJSON()` | Menjadi cetak biru abstrak identitas & validasi format dasar (NIP 8–15 digit, email valid) untuk seluruh aktor sistem. |
| 2 | **`Karyawan`** | Subclass `Pengguna` (IS-A) | `#jabatan`, `#tipeIkatan`, `#kuotaCuti`, `#statusAkun` | `getKuotaCuti()`, `setKuotaCuti()`, `kurangiKuotaCuti()`, `clockIn()`, `ajukanPermohonan()`, `getHakAkses()` | Merepresentasikan pegawai reguler dengan hak akses presensi mandiri, pengelolaan kuota cuti, dan pengajuan izin/koreksi. |
| 3 | **`AdminHRD`** | Subclass `Pengguna` (IS-A) | `#levelAdmin` | `verifikasiPresensi()`, `prosesApproval()`, `getHakAkses()` | Merepresentasikan pengelola SDM yang berwenang memverifikasi log GPS presensi dan menyetujui/menolak seluruh pengajuan polimorfik. |
| 4 | **`Presensi`** | Domain Entity (Association) | `#id`, `#kodeSesi`, `#employeeId`, `#status`, `#jarakMeter`, `#clockIn`, `#clockOut`, `static totalLogHariIni` | `catatMasuk()`, `catatPulang()`, `setStatusVerifikasi()`, `toJSON()` | Menyimpan dan memvalidasi siklus hidup kehadiran harian karyawan (clock-in, clock-out, keterlambatan, jarak geofence). |
| 5 | **`GeofenceZona`** | Domain Entity (Part of Composition) | `#namaLokasi`, `#kantorLat`, `#kantorLng`, `#radiusMeter` | `hitungJarakHaversine(lat, lng)`, `cekDalamRadius(lat, lng)` | Menghitung jarak geodesik (rumus Haversine dalam meter) dari koordinat perangkat ke titik kantor (default FIK UPNVJ `-6.316082, 106.7949605`). |
| 6 | **`PengaturanSistem`** | Domain Entity (Whole of Composition) | `#zonaUtama (GeofenceZona)`, `#kebijakan`, `#toleransiMenit` | `cekDalamRadius()`, `evaluasiLokasi(lat, lng, isMock)` | Mengelola kebijakan geofencing aktif (WFO Ketat, Hybrid, WFH) dan mengontrol siklus hidup `GeofenceZona` secara komposisi. |
| 7 | **`Divisi`** | Domain Entity (Aggregation + `Reportable`) | `#id`, `#kode`, `#nama`, `#kapasitasKursi`, `#anggota[]` | `tambahAnggota()`, `getPersentaseTerisi()`, `cetakRingkasan()` | Mengelola unit departemen, menghitung okupansi kapasitas kursi, dan mengagregasi daftar objek `Karyawan`. |
| 8 | **`Pengajuan`** | Abstract Class (`Validatable`) | `#id`, `#employeeId`, `#tglMulai`, `#tglSelesai`, `#durasiHari`, `#alasan`, `#status`, `#catatanApproval` | `abstract validasiSyarat()`, `abstract hitungDampakKuota()`, `setStatus()`, `getRingkasan()` | Kontrak abstrak untuk semua jenis permohonan ketidakhadiran/koreksi yang wajib melewati validasi sebelum diproses HRD. |
| 9 | **`CutiTahunan`** | Subclass `Pengajuan` | `#minHariH`, `#sisaKuotaSaatIni` | `validasiSyarat()` (override H-3 & cek kuota), `hitungDampakKuota()` (override return `durasiHari`) | Menegakkan aturan SOP pengajuan cuti minimal H-3 dan pemotongan kuota cuti tahunan. |
| 10 | **`IzinSakitSKD`** | Subclass `Pengajuan` | `#lampiranUrl` | `validasiSyarat()` (override wajib SKD > 1 hari), `hitungDampakKuota()` (override return `0`) | Memvalidasi kelengkapan Surat Keterangan Dokter (SKD) untuk izin sakit lebih dari 1 hari tanpa memotong kuota cuti. |
| 11 | **`IzinKhusus`** | Subclass `Pengajuan` | `#maksDurasiHari` | `validasiSyarat()` (override maks 3 hari), `hitungDampakKuota()` (override return `0`) | Mengelola izin keperluan khusus (pernikahan, duka, ujian) dengan batas durasi tertentu tanpa memotong cuti tahunan. |
| 12 | **`KoreksiPresensi`** | Subclass `Pengajuan` | `#jamAktual`, `#jamLembur` | `validasiSyarat()` (override validasi jam aktual/lembur), `hitungDampakKuota()` (override return `0`) | Memvalidasi permohonan perbaikan jam presensi, dinas luar, serta klaim tambahan jam lembur karyawan. |
| 13 | **`RekapLaporan`** | Domain Entity (`Reportable` + `Exportable`) | `#periode`, `#hariKerjaEfektif`, `#barisRekap[]`, `#nipTerdaftar (Set)`, `#petaDivisi (Map)` | `daftarkanDivisi()`, `tambahBaris()`, `cetakRingkasan()`, `exportToExcel()`, `exportToPDF(meta)` | Mengagregasi laporan kehadiran bulanan secara unik per NIP, memetakan divisi, dan menghasilkan output payroll Excel & PDF berkop resmi. |
| 14 | **`AppError` (+ 9 Subclass)** | Custom Exception Hierarchy | `#statusCode`, `#errorCode` | `toJSON()` | Menstandarisasi penanganan kesalahan bisnis (seperti `DiluarRadiusGeofenceError`, `KuotaCutiTidakCukupError`, `LampiranSkdWajibError`, `AksesDitolakError`). |
| 15 | **`BaseComponent` & `GeofenceMapComponent`** | Frontend Abstract UI & Subclass | `#container`, `#map`, `#geofenceCircle`, `#officeMarker`, `#employeeMarkers` | `mount()`, `abstract render()`, `bindEvents()`, `updateOfficePoint()`, `focusOffice()`, `destroy()` | Menyediakan kerangka komponen GUI berbasis OOP tanpa mencampurkan logika bisnis ke dalam event handler DOM. |

### Penjelasan 3 Jenis Relasi Antar Objek (Pertemuan 13–14)
1. **Composition (`PengaturanSistem *-- GeofenceZona`)** — di [`backend/src/models/GeofenceZona.js`](../backend/src/models/GeofenceZona.js):
   - Objek `GeofenceZona` **diinstansiasi langsung di dalam `constructor` milik `PengaturanSistem`** dan disimpan sebagai private field `#zonaUtama`. Jika `PengaturanSistem` dihancurkan, `GeofenceZona` ikut berakhir.
2. **Aggregation (`Divisi o-- Karyawan`)** — di [`backend/src/models/Divisi.js`](../backend/src/models/Divisi.js) & [`backend/src/services/DivisionService.js`](../backend/src/services/DivisionService.js):
   - Objek `Karyawan` dibuat secara mandiri terlebih dahulu lalu dimasukkan ke `Divisi` lewat `tambahAnggota(karyawan)`. Jika objek `Divisi` dihapus, objek `Karyawan` tetap eksis secara independen.
3. **Association (`AdminHRD ..> Presensi` & `AdminHRD ..> Pengajuan`)** — di [`backend/src/models/AdminHRD.js`](../backend/src/models/AdminHRD.js):
   - `AdminHRD` berkolaborasi dengan `Presensi` melalui `verifikasiPresensi(presensi, keputusan, catatan)` dan dengan `Pengajuan` melalui `prosesApproval(pengajuan, disetujui, catatan)` tanpa memiliki kepemilikan siklus hidup atas keduanya.

---

## 3. Penerapan 5 Prinsip Desain SOLID (Soal 1b)

Proyek ini menerapkan **kelima prinsip SOLID** (melebihi syarat minimal 3 prinsip pada soal UAS) secara nyata di dalam rancangan dan kode:

### 1. Single Responsibility Principle (SRP)
- **Contoh Class Nyata**:
  - [`GeofenceZona`](../backend/src/models/GeofenceZona.js): hanya menangani kalkulasi jarak Haversine & validasi radius koordinat.
  - [`AttendanceRepository`](../backend/src/repositories/AttendanceRepository.js): hanya menangani query SQL/Supabase ke tabel `attendances`.
  - [`AttendanceService`](../backend/src/services/AttendanceService.js): hanya mengorkestrasi aturan bisnis 3 mode presensi (`WFO`, `Hybrid`, `WFH`).
  - [`AttendanceController`](../backend/src/controllers/AttendanceController.js): hanya menerjemahkan HTTP Request/Response.
  - Di Frontend: [`GeofenceMapComponent`](../frontend/src/js/components/GeofenceMapComponent.js) khusus peta Leaflet, [`DatePickerHelper`](../frontend/src/js/components/DatePickerHelper.js) khusus pemilih tanggal dropdown, dan [`ReportDocumentBuilder`](../frontend/src/js/components/ReportDocumentBuilder.js) khusus pembentukan dokumen cetak PDF A4.
- **Alasan Desain**: Ketika koordinat kantor atau tampilan PDF berubah, modifikasi cukup dilakukan pada 1 class spesifik tanpa risiko merusak query database atau autentikasi.

### 2. Open/Closed Principle (OCP)
- **Contoh Class Nyata**:
  - Hierarki abstrak [`Pengajuan`](../backend/src/models/Pengajuan.js) beserta 4 subclass-nya di [`SubPengajuan.js`](../backend/src/models/SubPengajuan.js) (`CutiTahunan`, `IzinSakitSKD`, `IzinKhusus`, `KoreksiPresensi`) dan pemrosesnya di [`AdminHRD.prosesApproval()`](../backend/src/models/AdminHRD.js) serta [`LeaveService`](../backend/src/services/LeaveService.js).
- **Alasan Desain**: Sistem **terbuka untuk ekstensi** namun **tertutup untuk modifikasi**. Jika perusahaan menambah jenis permohonan baru (misalnya `CutiMelahirkan`), pengembang cukup membuat subclass baru `extends Pengajuan` dengan meng-override `validasiSyarat()` dan `hitungDampakKuota()` tanpa mengubah logika inti `AdminHRD.prosesApproval()` maupun class `Pengajuan`.

### 3. Liskov Substitution Principle (LSP)
- **Contoh Class Nyata**:
  - `Karyawan` dan `AdminHRD` dapat mensubstitusi referensi `Pengguna` secara penuh pada [`AuthMiddleware`](../backend/src/middlewares/AuthMiddleware.js) (`req.currentUser.getHakAkses()` dan `req.currentUser.toJSON()`).
  - Seluruh subclass `Pengajuan` (`CutiTahunan`, `IzinSakitSKD`, `IzinKhusus`, `KoreksiPresensi`) dapat mensubstitusi tipe `Pengajuan` pada pemanggilan polimorfik `model.validasiSyarat()` dan `pengajuan.hitungDampakKuota()` di [`LeaveService.js`](../backend/src/services/LeaveService.js).
  - Seluruh halaman UI (`EmployeeDashboardPage`, `HrdDashboardPage`, `ForgotPasswordPage`, dll.) dapat mensubstitusi [`BaseComponent`](../frontend/src/js/components/BaseComponent.js) pada router [`AttendifyApp`](../frontend/src/js/main.js).
- **Alasan Desain**: Menjamin konsistensi perilaku saat *dynamic dispatch* di runtime sehingga pemanggil tidak perlu memeriksa `if/else` tipe subclass secara manual.

### 4. Interface Segregation Principle (ISP)
- **Contoh Class Nyata**:
  - Kontrak interface di [`backend/src/interfaces/Contracts.js`](../backend/src/interfaces/Contracts.js) dipecah menjadi 3 kontrak spesifik dan kecil:
    - `ValidatableContract` (`['validasiSyarat']`) → diimplementasikan oleh `Pengajuan`.
    - `ReportableContract` (`['cetakRingkasan']`) → diimplementasikan oleh `Divisi` dan `RekapLaporan`.
    - `ExportableContract` (`['exportToExcel', 'exportToPDF']`) → diimplementasikan hanya oleh `RekapLaporan`.
- **Alasan Desain**: Tidak menggabungkan semua method ke dalam satu *fat interface*. Class `Divisi` tidak dipaksa mengimplementasikan `exportToPDF()` atau `validasiSyarat()` yang tidak dibutuhkannya, sementara `RekapLaporan` dapat mengimplementasikan multiple interface (`Reportable` + `Exportable`) sekaligus.

### 5. Dependency Inversion Principle (DIP)
- **Contoh Class Nyata**:
  - Constructor Injection pada seluruh class Service:
    - [`AuthService`](../backend/src/services/AuthService.js): `constructor(employeeRepo = new EmployeeRepository(), supabaseProvider = () => SupabaseConnection.getInstance())`
    - [`AttendanceService`](../backend/src/services/AttendanceService.js): menerima `attendanceRepo`, `configRepo`, `employeeRepo`, `leaveRepo` melalui constructor.
    - [`LeaveService`](../backend/src/services/LeaveService.js), [`EmployeeService`](../backend/src/services/EmployeeService.js), [`DivisionService`](../backend/src/services/DivisionService.js), [`ReportService`](../backend/src/services/ReportService.js).
- **Alasan Desain**: Modul level tinggi (*Service* / logika bisnis) tidak terikat keras (*tightly coupled*) pada instansiasi langsung database Supabase. Hasil nyatanya terbukti pada seluruh **18 automated unit & integration test** di `backend/tests/` yang dapat menyuntikkan *mock repository* dan memverifikasi seluruh skenario bisnis dalam hitungan milidetik tanpa merusak data produksi.

---

## 4. Ringkasan Pemetaan Materi PBO (Pertemuan 2–14) di Kode Final

| Pertemuan | Topik Modul PBO | File Implementasi Nyata di Proyek |
| :---: | :--- | :--- |
| **P2** | Class, Object, Attribute, Method | Seluruh file di `backend/src/models/`, `services/`, `controllers/`, `frontend/src/js/` |
| **P3** | Constructor, `this`, `static` | `Pengguna.js` (`static totalPenggunaAktif`), `Presensi.js` (`static totalLogHariIni`), `DatePickerHelper.js`, `Formatters.js` |
| **P4** | Encapsulation (`private #`, Getter/Setter + Validasi) | Seluruh field `#` pada `Pengguna.js`, `Karyawan.js`, `GeofenceZona.js`, `GeofenceMapComponent.js`, `ApiClient.js` |
| **P5–P6** | Inheritance (`extends`, `super(...)`, IS-A vs HAS-A) | `Karyawan`/`AdminHRD extends Pengguna`; 4 subclass `extends Pengajuan`; `BaseRepository` → 6 repo; `BaseComponent` → 13 halaman & komponen UI |
| **P7** | Polymorphism (Overriding & Dynamic Dispatch) | Override `validasiSyarat()`, `hitungDampakKuota()` di `LeaveService.js`; `getHakAkses()` di `AuthMiddleware.js`; `render()` & `bindEvents()` di seluruh halaman |
| **P9** | Abstract Class & Abstract Method | `Pengguna.js`, `Pengajuan.js`, `BaseRepository.js`, `BaseComponent.js` (dilengkapi guard `new.target`) |
| **P10** | Interface & Multiple Interface Implementation | `backend/src/interfaces/Contracts.js` (`Validatable`, `Reportable`, `Exportable`) + `assertImplements()` |
| **P11** | Exception Handling & Custom Exception | `backend/src/exceptions/AppError.js` (`AppError` + 9 subclass) + global error handler Express di `app.js` + `ApiError` di frontend |
| **P12** | Collection Framework (`Array`, `Set`, `Map`) | `RekapLaporan.js` (`Map` divisi, `Set` NIP unik, `Array` baris), `AuthService.js` (`Set` `#revokedTokens` & `#usedResetTokens`) |
| **P13** | Prinsip Desain SOLID (SRP, OCP, LSP, ISP, DIP) | Pemisahan layer MVC-Service-Repo, hierarki `Pengajuan`, `Contracts.js`, dan Constructor Injection di semua Service |
| **P14** | Relasi Antar Objek (Association, Aggregation, Composition) | `Divisi o-- Karyawan` (Aggregation); `PengaturanSistem *-- GeofenceZona` (Composition); `AdminHRD ..> Presensi/Pengajuan` (Association) |
