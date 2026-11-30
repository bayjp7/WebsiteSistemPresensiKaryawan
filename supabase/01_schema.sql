-- ============================================================================
-- ATTENDIFY - SUPABASE POSTGRESQL SCHEMA (UAS PBO)
-- Menara Digital Lt. 4 | Geofencing WFO 15 Meter | RBAC Karyawan & HRD
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES (Konsisten dengan badge & status pada desain Figma)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role_enum AS ENUM ('karyawan', 'hrd');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE employment_type_enum AS ENUM ('tetap', 'kontrak', 'magang');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE account_status_enum AS ENUM ('aktif', 'cuti', 'dinas_luar', 'nonaktif');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_policy_enum AS ENUM ('wfo_ketat', 'hybrid_dinas_luar', 'darurat_wfh');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_status_enum AS ENUM ('tepat_waktu', 'terlambat', 'dinas_luar', 'alpha');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE leave_category_enum AS ENUM ('cuti', 'sakit', 'izin', 'koreksi', 'lembur');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE approval_status_enum AS ENUM ('menunggu', 'disetujui', 'ditolak');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. TABEL DIVISIONS (Layar 08 & 08B)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode VARCHAR(16) NOT NULL UNIQUE,                 -- Contoh: DIV-IT, DIV-FIN
  nama VARCHAR(100) NOT NULL,                       -- Contoh: IT - Development
  deskripsi TEXT,
  lokasi_lantai VARCHAR(100) DEFAULT 'Menara Digital Lt. 4 (15m)',
  kapasitas_kursi INTEGER NOT NULL DEFAULT 10 CHECK (kapasitas_kursi > 0),
  kebijakan_presensi attendance_policy_enum NOT NULL DEFAULT 'wfo_ketat',
  head_employee_id UUID,                            -- FK ditambahkan setelah tabel employees dibuat
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. TABEL EMPLOYEES (Layar 01, 02, 04, 04 Modal, 10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,                         -- Relasi ke auth.users(id) Supabase Auth
  nip VARCHAR(20) NOT NULL UNIQUE,                  -- Contoh: 2510511163
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  division_id UUID REFERENCES public.divisions(id) ON DELETE SET NULL,
  jabatan VARCHAR(100) NOT NULL,
  tipe_ikatan employment_type_enum NOT NULL DEFAULT 'tetap',
  role user_role_enum NOT NULL DEFAULT 'karyawan',
  kuota_cuti_tahunan INTEGER NOT NULL DEFAULT 12 CHECK (kuota_cuti_tahunan >= 0),
  kuota_cuti_terpakai INTEGER NOT NULL DEFAULT 0 CHECK (kuota_cuti_terpakai >= 0),
  status_akun account_status_enum NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_kuota_cuti CHECK (kuota_cuti_terpakai <= kuota_cuti_tahunan)
);

-- Tambahkan FK head_employee_id pada divisions
ALTER TABLE public.divisions
  DROP CONSTRAINT IF EXISTS fk_divisions_head;
ALTER TABLE public.divisions
  ADD CONSTRAINT fk_divisions_head
  FOREIGN KEY (head_employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 4. TABEL SYSTEM CONFIGS (Layar 11 - Pengaturan Sistem & Geofence HRD)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_configs (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),  -- Singleton row configuration
  nama_lokasi VARCHAR(150) NOT NULL DEFAULT 'Fakultas Ilmu Komputer UPNVJ',
  alamat_lengkap TEXT NOT NULL DEFAULT 'Fakultas Ilmu Komputer, UPN Veteran Jakarta, Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan',
  kantor_lat DOUBLE PRECISION NOT NULL DEFAULT -6.316082,
  kantor_lng DOUBLE PRECISION NOT NULL DEFAULT 106.7949605,
  radius_meter DOUBLE PRECISION NOT NULL DEFAULT 15.0 CHECK (radius_meter > 0),
  kebijakan_geofence attendance_policy_enum NOT NULL DEFAULT 'wfo_ketat',
  jam_masuk TIME NOT NULL DEFAULT '08:00:00',
  batas_tepat_waktu TIME NOT NULL DEFAULT '08:15:00',
  jam_pulang TIME NOT NULL DEFAULT '17:00:00',
  kuota_cuti_default INTEGER NOT NULL DEFAULT 12 CHECK (kuota_cuti_default >= 0),
  min_hari_pengajuan_cuti INTEGER NOT NULL DEFAULT 3 CHECK (min_hari_pengajuan_cuti >= 0),
  updated_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. TABEL ATTENDANCES (Layar 02, 02B, 03, 03B, 06)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode_sesi VARCHAR(30) UNIQUE,                     -- Contoh: #ATT-2610-001
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  clock_in TIMESTAMPTZ,
  clock_out TIMESTAMPTZ,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  jarak_meter DOUBLE PRECISION CHECK (jarak_meter >= 0),
  akurasi_gps_meter DOUBLE PRECISION DEFAULT 3.0,
  is_mock_location BOOLEAN NOT NULL DEFAULT FALSE,
  lokasi_label VARCHAR(120) DEFAULT 'Menara Digital',
  status attendance_status_enum NOT NULL DEFAULT 'tepat_waktu',
  keterlambatan_menit INTEGER NOT NULL DEFAULT 0 CHECK (keterlambatan_menit >= 0),
  catatan_karyawan TEXT,
  catatan_hrd TEXT,
  verified_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_employee_attendance_date UNIQUE (employee_id, tanggal)
);

-- ----------------------------------------------------------------------------
-- 6. TABEL LEAVE REQUESTS (Layar 05, 07, 10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  kategori leave_category_enum NOT NULL,
  tgl_mulai DATE NOT NULL,
  tgl_selesai DATE NOT NULL,
  durasi_hari INTEGER NOT NULL DEFAULT 1 CHECK (durasi_hari > 0),
  jam_aktual VARCHAR(40),                           -- Khusus kategori koreksi/lembur (mis. "08:02 - 19:30 WIB")
  tambahan_jam_lembur NUMERIC(4,1) DEFAULT 0,
  alasan TEXT NOT NULL,
  lampiran_nama VARCHAR(200),
  lampiran_url TEXT,
  lampiran_size_kb INTEGER,
  delegasi_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  status approval_status_enum NOT NULL DEFAULT 'menunggu',
  catatan_approval TEXT,
  approved_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_leave_dates CHECK (tgl_selesai >= tgl_mulai)
);

-- ----------------------------------------------------------------------------
-- 7. INDEXES & AUTO-UPDATED_AT TRIGGERS
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_employees_division ON public.employees(division_id);
CREATE INDEX IF NOT EXISTS idx_employees_nip ON public.employees(nip);
CREATE INDEX IF NOT EXISTS idx_attendances_tanggal ON public.attendances(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_attendances_employee_date ON public.attendances(employee_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_leaves_status ON public.leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON public.leave_requests(employee_id);

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_divisions_updated ON public.divisions;
CREATE TRIGGER trg_divisions_updated BEFORE UPDATE ON public.divisions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_employees_updated ON public.employees;
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_attendances_updated ON public.attendances;
CREATE TRIGGER trg_attendances_updated BEFORE UPDATE ON public.attendances
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_leaves_updated ON public.leave_requests;
CREATE TRIGGER trg_leaves_updated BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. SQL VIEW REKAPITULASI BULANAN (Mendukung Layar 06 - node 36:717)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_monthly_attendance_recap AS
SELECT
  e.id AS employee_id,
  e.nip,
  e.nama,
  e.email,
  d.kode AS division_kode,
  d.nama AS division_nama,
  DATE_TRUNC('month', a.tanggal)::DATE AS periode_bulan,
  COUNT(a.id) FILTER (WHERE a.status IN ('tepat_waktu', 'terlambat', 'dinas_luar')) AS total_hadir_hari,
  COUNT(a.id) FILTER (WHERE a.status = 'terlambat') AS total_terlambat_kali,
  COALESCE(
    SUM(
      CASE
        WHEN a.clock_in IS NOT NULL AND a.clock_out IS NOT NULL
        THEN EXTRACT(EPOCH FROM (a.clock_out - a.clock_in)) / 3600.0
        ELSE 0
      END
    ), 0
  )::NUMERIC(6,1) AS total_jam_kerja
FROM public.employees e
LEFT JOIN public.divisions d ON d.id = e.division_id
LEFT JOIN public.attendances a ON a.employee_id = e.id
GROUP BY e.id, e.nip, e.nama, e.email, d.kode, d.nama, DATE_TRUNC('month', a.tanggal)::DATE;

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE BUCKET & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('lampiran-izin', 'lampiran-izin', false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

-- Kebijakan dasar untuk user terautentikasi membaca data organisasi & dirinya sendiri
-- Catatan: Backend Node.js menggunakan SERVICE_ROLE_KEY yang melewati RLS secara aman
-- setelah melakukan otorisasi RBAC berbasis OOP.
DROP POLICY IF EXISTS "Allow authenticated read divisions" ON public.divisions;
CREATE POLICY "Allow authenticated read divisions"
  ON public.divisions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated read system_configs" ON public.system_configs;
CREATE POLICY "Allow authenticated read system_configs"
  ON public.system_configs FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Employees read own profile or HRD reads all" ON public.employees;
CREATE POLICY "Employees read own profile or HRD reads all"
  ON public.employees FOR SELECT TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.employees me
      WHERE me.auth_user_id = auth.uid() AND me.role = 'hrd'
    )
  );

-- ----------------------------------------------------------------------------
-- 10. SCHEMA & TABLE GRANTS (Memastikan service_role & authenticated dapat akses)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
