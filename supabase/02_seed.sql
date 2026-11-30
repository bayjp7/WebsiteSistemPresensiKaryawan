-- ============================================================================
-- ATTENDIFY - DATA SEED AWAL (KONSISTEN DENGAN DESAIN FIGMA 15 LAYAR)
-- ============================================================================

-- 1. Konfigurasi Geofence & Aturan Sistem (Layar 11)
INSERT INTO public.system_configs (
  id, nama_lokasi, alamat_lengkap, kantor_lat, kantor_lng,
  radius_meter, kebijakan_geofence, jam_masuk, batas_tepat_waktu, jam_pulang,
  kuota_cuti_default, min_hari_pengajuan_cuti
) VALUES (
  1,
  'Fakultas Ilmu Komputer UPNVJ',
  'Fakultas Ilmu Komputer, UPN Veteran Jakarta, Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan.',
  -6.316082,
  106.7949605,
  15.0,
  'wfo_ketat',
  '08:00:00',
  '08:15:00',
  '17:00:00',
  12,
  3
) ON CONFLICT (id) DO NOTHING;

-- 2. Data 5 Divisi Resmi (Layar 03 & 08)
INSERT INTO public.divisions (kode, nama, deskripsi, lokasi_lantai, kapasitas_kursi, kebijakan_presensi)
VALUES
  ('DIV-IT',  'IT - Development',       'Pengembangan sistem backend, frontend, dan infrastruktur cloud.', 'Menara Digital Lt. 4 (15m)', 15, 'wfo_ketat'),
  ('DIV-FIN', 'Finance & Accounting',   'Pengelolaan anggaran, payroll, dan audit keuangan perusahaan.',   'Menara Digital Lt. 4 (15m)', 10, 'wfo_ketat'),
  ('DIV-MKT', 'Marketing & Growth',     'Strategi akuisisi klien, branding, dan kemitraan eksternal.',    'Menara Digital Lt. 4 (15m)', 10, 'hybrid_dinas_luar'),
  ('DIV-OPS', 'Operasional & Logistik', 'Koordinasi operasional kantor dan distribusi logistik lapangan.', 'Menara Digital Lt. 4 (15m)', 12, 'hybrid_dinas_luar'),
  ('DIV-HRD', 'Human Resources (HRD)',  'Manajemen SDM, rekrutmen, kepatuhan SOP, dan presensi.',        'Menara Digital Lt. 4 (15m)', 8,  'wfo_ketat')
ON CONFLICT (kode) DO NOTHING;

-- 3. Data Karyawan Utama (Sesuai Layar 01, 02, 03, 04, 05, 06, 07, 08, 10)
INSERT INTO public.employees (nip, nama, email, division_id, jabatan, tipe_ikatan, role, kuota_cuti_tahunan, kuota_cuti_terpakai, status_akun)
VALUES
  ('2510511150', 'Sinta Maharani',   'sinta.m@attendify.id',        (SELECT id FROM public.divisions WHERE kode = 'DIV-HRD'), 'HR Admin Lead',         'tetap',   'hrd',      12, 0, 'aktif'),
  ('2510511157', 'Kevin Pratama',    'kevin.pratama@attendify.id',  (SELECT id FROM public.divisions WHERE kode = 'DIV-IT'),  'Head of IT / Full Stack','tetap',   'karyawan', 12, 2, 'aktif'),
  ('2510511158', 'Dina Novitasari',  'dina.novita@attendify.id',    (SELECT id FROM public.divisions WHERE kode = 'DIV-FIN'), 'Accounting Specialist', 'tetap',   'karyawan', 12, 4, 'aktif'),
  ('2510511159', 'Fajar Aditya',     'fajar.aditya@attendify.id',   (SELECT id FROM public.divisions WHERE kode = 'DIV-HRD'), 'People Operations',     'tetap',   'hrd',      12, 0, 'aktif'),
  ('2510511160', 'Ayu Damayanti',    'ayu.damayanti@attendify.id',  (SELECT id FROM public.divisions WHERE kode = 'DIV-MKT'), 'Growth Strategist',     'kontrak', 'karyawan', 12, 1, 'cuti'),
  ('2510511161', 'Rizky Ramadhan',   'rizky.r@attendify.id',        (SELECT id FROM public.divisions WHERE kode = 'DIV-OPS'), 'Field Logistics Lead',  'kontrak', 'karyawan', 12, 1, 'aktif'),
  ('2510511163', 'Rafiansyah S.',    'rafiansyah@attendify.id',     (SELECT id FROM public.divisions WHERE kode = 'DIV-IT'),  'Full Stack Developer',  'tetap',   'karyawan', 12, 2, 'aktif'),
  ('2510511140', 'Bayu Aji Prakoso', 'bayu.aji@attendify.id',       (SELECT id FROM public.divisions WHERE kode = 'DIV-IT'),  'Backend Developer',     'tetap',   'karyawan', 12, 1, 'aktif'),
  ('2510511162', 'Budi Santoso',     'budi.santoso@attendify.id',   (SELECT id FROM public.divisions WHERE kode = 'DIV-IT'),  'Backend Developer',     'tetap',   'karyawan', 12, 0, 'aktif')
ON CONFLICT (nip) DO NOTHING;

-- 4. Tetapkan Head of Department per Divisi (Layar 08)
UPDATE public.divisions SET head_employee_id = (SELECT id FROM public.employees WHERE nip = '2510511157') WHERE kode = 'DIV-IT';
UPDATE public.divisions SET head_employee_id = (SELECT id FROM public.employees WHERE nip = '2510511158') WHERE kode = 'DIV-FIN';
UPDATE public.divisions SET head_employee_id = (SELECT id FROM public.employees WHERE nip = '2510511160') WHERE kode = 'DIV-MKT';
UPDATE public.divisions SET head_employee_id = (SELECT id FROM public.employees WHERE nip = '2510511161') WHERE kode = 'DIV-OPS';
UPDATE public.divisions SET head_employee_id = (SELECT id FROM public.employees WHERE nip = '2510511159') WHERE kode = 'DIV-HRD';

-- 5. Sample Log Presensi 5 Hari Kerja Terakhir Rafiansyah S. (Layar 02) & Stream HRD (Layar 03)
INSERT INTO public.attendances (kode_sesi, employee_id, tanggal, clock_in, clock_out, lat, lng, jarak_meter, akurasi_gps_meter, status, keterlambatan_menit)
VALUES
  ('#ATT-2610-101', (SELECT id FROM public.employees WHERE nip = '2510511163'), '2026-10-19', '2026-10-19 08:00:00+07', '2026-10-19 17:10:00+07', -6.21852, 106.80241, 7.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-102', (SELECT id FROM public.employees WHERE nip = '2510511163'), '2026-10-20', '2026-10-20 07:55:00+07', '2026-10-20 17:02:00+07', -6.21851, 106.80239, 5.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-103', (SELECT id FROM public.employees WHERE nip = '2510511163'), '2026-10-21', '2026-10-21 08:22:00+07', '2026-10-21 17:30:00+07', -6.21858, 106.80244, 11.0, 3.0, 'terlambat',   7),
  ('#ATT-2610-104', (SELECT id FROM public.employees WHERE nip = '2510511163'), '2026-10-22', '2026-10-22 08:02:00+07', '2026-10-22 17:15:00+07', -6.21854, 106.80242, 8.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-105', (SELECT id FROM public.employees WHERE nip = '2510511163'), '2026-10-23', '2026-10-23 07:58:00+07', '2026-10-23 17:05:00+07', -6.21853, 106.80240, 6.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-201', (SELECT id FROM public.employees WHERE nip = '2510511157'), '2026-10-26', '2026-10-26 08:14:00+07', NULL,                     -6.21854, 106.80242, 8.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-202', (SELECT id FROM public.employees WHERE nip = '2510511161'), '2026-10-26', '2026-10-26 08:25:00+07', NULL,                     -6.21861, 106.80245, 14.0, 3.0, 'terlambat',   10),
  ('#ATT-2610-203', (SELECT id FROM public.employees WHERE nip = '2510511159'), '2026-10-26', '2026-10-26 07:58:00+07', NULL,                     -6.21851, 106.80239, 5.0,  3.0, 'tepat_waktu', 0),
  ('#ATT-2610-204', (SELECT id FROM public.employees WHERE nip = '2510511140'), '2026-10-26', '2026-10-26 07:45:00+07', NULL,                     -6.21853, 106.80240, 6.0,  3.0, 'tepat_waktu', 0)
ON CONFLICT (employee_id, tanggal) DO NOTHING;

-- 6. Sample Permohonan Izin, Sakit & Cuti (Layar 05 & 07)
INSERT INTO public.leave_requests (employee_id, kategori, tgl_mulai, tgl_selesai, durasi_hari, alasan, lampiran_nama, lampiran_size_kb, delegasi_employee_id, status, catatan_approval)
VALUES
  ((SELECT id FROM public.employees WHERE nip = '2510511157'), 'sakit', '2026-10-24', '2026-10-25', 2, 'Demam tinggi & flu berat (rawat jalan)',           'skd_kevin.pdf',       310, NULL, 'menunggu',  NULL),
  ((SELECT id FROM public.employees WHERE nip = '2510511158'), 'cuti',  '2026-10-28', '2026-10-30', 3, 'Acara keluarga luar kota (sisa 8 hari)',           'form_cuti.pdf',       280, NULL, 'menunggu',  NULL),
  ((SELECT id FROM public.employees WHERE nip = '2510511160'), 'izin',  '2026-10-26', '2026-10-26', 1, 'Pengurusan dokumen kependudukan',                   'bukti_antrean.pdf',   195, NULL, 'menunggu',  NULL),
  ((SELECT id FROM public.employees WHERE nip = '2510511159'), 'cuti',  '2026-11-02', '2026-11-04', 3, 'Cuti tahunan terjadwal Q4',                        'schedule_cuti.pdf',   250, NULL, 'menunggu',  NULL),
  ((SELECT id FROM public.employees WHERE nip = '2510511161'), 'sakit', '2026-10-18', '2026-10-19', 2, 'Radang tenggorokan & demam',                        'resep_dokter.pdf',    340, NULL, 'disetujui', 'Disetujui (HRD)'),
  ((SELECT id FROM public.employees WHERE nip = '2510511162'), 'izin',  '2026-10-15', '2026-10-15', 1, 'Urusan pribadi mendadak (tanpa H-1)',               NULL,                  NULL,NULL, 'ditolak',   'Ditolak (SOP H-1)'),
  ((SELECT id FROM public.employees WHERE nip = '2510511163'), 'sakit', '2026-10-18', '2026-10-19', 2, 'Sakit Flu Berat (Rawat Jalan)',                     'skd_rafiansyah.pdf',  410, (SELECT id FROM public.employees WHERE nip = '2510511140'), 'disetujui', 'Disetujui HRD')
;
