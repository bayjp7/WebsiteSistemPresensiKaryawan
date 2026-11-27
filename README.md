# Attendify — Sistem Presensi Karyawan Berbasis Geofencing GPS (Fullstack OOP)

Proyek **UAS Pemrograman Berorientasi Objek (PBO)** — implementasi fullstack website dari desain Figma **Attendify** (`uas pbo`, 15 layar + *Design Tokens*) menggunakan:
- **Frontend**: HTML5, CSS3 (*Design Tokens* Figma), JavaScript ES6+ Modules (OOP)
- **Backend**: Node.js + Express (JavaScript ES6+ OOP)
- **Database, Auth & Storage**: Supabase (PostgreSQL, Supabase Auth, Supabase Storage)

---

## Struktur Workspace

```text
WebsiteSistemPresensiKaryawan/
├── README.md
├── docs/
│   └── CLASS_DIAGRAM.md          # Pemetaan Class Diagram & seluruh konsep PBO (P2–P13)
├── supabase/
│   ├── 01_schema.sql             # DDL tabel relasional, index, trigger, view rekap, RLS, bucket
│   └── 02_seed.sql               # Data awal konsisten sesuai desain Figma (5 divisi, SDM, presensi, cuti)
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── app.js                # Entry point server Express + OOP Error Middleware
│       ├── config/               # Wrapper koneksi Supabase (Encapsulation)
│       ├── exceptions/           # Custom Exceptions (P11)
│       ├── interfaces/           # Kontrak Interface JS (P10)
│       ├── models/               # Abstract, Inheritance, Polymorphism, Relasi OOP (P2–P9, P13)
│       ├── repositories/         # Akses DB + Collection List/Set/Map (P12)
│       ├── services/             # Business logic (Geofence, Presensi, Cuti, Rekap Laporan)
│       ├── controllers/          # Handler HTTP request/response
│       └── routes/               # Routing API RESTful
└── frontend/
    ├── index.html                # Layar 01 - Login Sistem Presensi
    ├── css/
    │   ├── tokens.css            # Variabel warna & tipografi dari Figma Design Tokens
    │   └── layout.css            # Shell layout Left_Dock + Topbar + Card + Modal
    └── src/
        └── js/
            ├── core/             # ApiClient (Encapsulation & Exception handling)
            ├── components/       # BaseComponent (Abstract UI) & komponen reusable
            └── pages/            # Controller OOP tiap halaman
```

---

## Cara Setup Awal (Langkah 1)

1. **Setup Database di Supabase**:
   - Buka Dashboard Supabase → **SQL Editor**.
   - Jalankan `supabase/01_schema.sql` untuk membuat tabel, relasi, view rekap, RLS, dan bucket `lampiran-izin`.
   - Jalankan `supabase/02_seed.sql` untuk mengisi data awal sesuai desain Figma.
2. **Setup Environment Backend**:
   - Masuk ke folder `backend/`, salin `.env.example` menjadi `.env`, lalu isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` dari Project Settings → API di Supabase.
   - Jalankan `npm install` (akan dilengkapi di Langkah 2 saat implementasi service & controller).
3. **Dokumentasi PBO**:
   - Lihat [`docs/CLASS_DIAGRAM.md`](docs/CLASS_DIAGRAM.md) untuk diagram relasi class dan pemetaan materi Pertemuan 2–13.
