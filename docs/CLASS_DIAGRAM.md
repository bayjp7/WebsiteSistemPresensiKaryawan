# Class Diagram & Pemetaan Konsep PBO — Attendify

Diagram berikut memetakan arsitektur Object-Oriented Programming (OOP) untuk **Attendify** agar mencakup seluruh materi Praktikum PBO (Pertemuan 2 s.d. 13).

```mermaid
classDiagram
    direction TB

    %% P10: Interfaces (Can-Do Contracts)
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
        +exportToPDF()* object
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
        +getHakAkses()* String[]
    }

    class Karyawan {
        -String #jabatan
        -String #tipeIkatan
        -int #kuotaCuti
        +getKuotaCuti() int
        +setKuotaCuti(int kuota) void
        +clockIn(Presensi p, LokasiGeofence zona) Presensi
        +ajukanPermohonan(Pengajuan p) Pengajuan
        +getHakAkses() String[]
    }

    class AdminHRD {
        -String #levelAdmin
        +verifikasiPresensi(Presensi p, String keputusan) void
        +prosesApproval(Pengajuan p, boolean setujui, String catatan) void
        +getHakAkses() String[]
    }

    Pengguna <|-- Karyawan : extends (IS-A)
    Pengguna <|-- AdminHRD : extends (IS-A)

    %% P9 + P7: Abstract Pengajuan & Polymorphism
    class Pengajuan {
        <<abstract>>
        -String #id
        -String #alasan
        -int #durasiHari
        -String #status
        +validasiSyarat()* boolean
        +hitungDampakKuota()* int
        +getRingkasan() object
    }

    class CutiTahunan {
        -int #minHariH
        -String #delegasiId
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    class IzinSakitSKD {
        -String #lampiranSkdUrl
        +validasiSyarat() boolean
        +hitungDampakKuota() int
    }

    class IzinKhusus {
        -String #kategoriKhusus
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
        -int #toleransiMenit
        +cekDalamRadius(double lat, double lng) object
    }
    class GeofenceZona {
        -double #kantorLat
        -double #kantorLng
        -double #radiusMeter
        +hitungJarakHaversine(double lat, double lng) number
    }
    PengaturanSistem *-- GeofenceZona : Composition (dibuat di dalam constructor)

    %% P13: Association (AdminHRD memverifikasi Presensi)
    class Presensi {
        -String #kodeSesi
        -String #status
        -double #jarakMeter
        +static int totalLogHariIni
        +catatMasuk(double jarak, double batas) void
        +catatPulang() void
    }
    Karyawan ..> Presensi : Association
    AdminHRD ..> Presensi : Association (verifikasiPresensi)

    %% P10 + P12 + P13: RekapLaporan (Composition BarisRekap + Collection Map/Set)
    class RekapLaporan {
        -String #periode
        -Map~String, Divisi~ #petaDivisi
        -Set~String~ #nipTerdaftar
        -Array #barisRekap
        +exportToExcel() object
        +exportToPDF() object
        +cetakRingkasan() object
    }
    Exportable <|.. RekapLaporan : implements
    Reportable <|.. RekapLaporan : implements
```

---

## Ringkasan Lokasi Penerapan Materi PBO di Kode

| Pertemuan | Topik Modul | File Implementasi di Project |
| :--- | :--- | :--- |
| **P2** | Class, Object, Attribute, Method | Seluruh file di `backend/src/models/` & `frontend/src/js/` |
| **P3** | Constructor Overloading, `this`, `static` | `Pengguna.js`, `Presensi.js` (`static totalLogHariIni`), `Karyawan.js` |
| **P4** | Encapsulation (`private #`, Getter/Setter + Validasi) | Seluruh atribut `#` di `Karyawan.js`, `GeofenceZona.js`, `ApiClient.js` |
| **P5–P6** | Inheritance (`extends`, `super(...)`, IS-A vs HAS-A) | `Karyawan`/`AdminHRD extends Pengguna`; `CutiTahunan`/`IzinSakitSKD` `extends Pengajuan` |
| **P7** | Polymorphism (Overloading, Overriding, Dynamic Dispatch) | Override `validasiSyarat()`, `hitungDampakKuota()`, `getHakAkses()` |
| **P9** | Abstract Class & Abstract Method | `Pengguna.js`, `Pengajuan.js`, dan `BaseComponent.js` (frontend) |
| **P10** | Interface & Multiple Implementation | `backend/src/interfaces/Contracts.js` (`Validatable`, `Reportable`, `Exportable`) |
| **P11** | Exception Handling & Custom Exception | `backend/src/exceptions/AppError.js` (`DiluarRadiusGeofenceError`, `KuotaCutiTidakCukupError`, dll) |
| **P12** | Collection Framework (`List/Array`, `Set`, `Map`) | `RekapLaporan.js` (`Map` divisi, `Set` NIP unik, `Array` baris laporan) & `BaseRepository.js` |
| **P13** | Association, Aggregation, Composition | `Divisi` o-- `Karyawan` (Aggregation); `PengaturanSistem` *-- `GeofenceZona` (Composition); `AdminHRD` ..> `Presensi` (Association) |
