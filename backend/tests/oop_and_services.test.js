import test from 'node:test';
import assert from 'node:assert/strict';

import { Pengguna } from '../src/models/Pengguna.js';
import { Karyawan } from '../src/models/Karyawan.js';
import { AdminHRD } from '../src/models/AdminHRD.js';
import { Divisi } from '../src/models/Divisi.js';
import { PengaturanSistem } from '../src/models/GeofenceZona.js';
import { Pengajuan } from '../src/models/Pengajuan.js';
import { CutiTahunan, IzinSakitSKD, IzinKhusus, KoreksiPresensi } from '../src/models/SubPengajuan.js';
import { Presensi } from '../src/models/Presensi.js';
import { RekapLaporan } from '../src/models/RekapLaporan.js';
import {
  AksesDitolakError,
  AutentikasiGagalError,
  DiluarRadiusGeofenceError,
  KuotaCutiTidakCukupError,
  MockLocationTerdeteksiError,
  ValidasiInputError
} from '../src/exceptions/AppError.js';
import { AuthService } from '../src/services/AuthService.js';
import { EmployeeService } from '../src/services/EmployeeService.js';
import { AttendanceService } from '../src/services/AttendanceService.js';
import { LeaveService } from '../src/services/LeaveService.js';
import { AttendifyServer } from '../src/app.js';

test('PBO Abstract Class Guard: Pengguna & Pengajuan tidak dapat diinstansiasi langsung', () => {
  assert.throws(() => new Pengguna({ nip: '2510511163', nama: 'Test', email: 't@attendify.id' }), TypeError);
  assert.throws(
    () => new Pengajuan({ employeeId: '1', tglMulai: '2026-12-01', tglSelesai: '2026-12-01', alasan: 'Alasan valid' }),
    TypeError
  );
});

test('PBO Inheritance & Polymorphism: Karyawan vs AdminHRD getHakAkses()', () => {
  const k = new Karyawan({ id: 'e1', nip: '2510511163', nama: 'Rafiansyah', email: 'r@attendify.id' });
  const h = new AdminHRD({ id: 'h1', nip: '2510511150', nama: 'Sinta', email: 's@attendify.id' });
  assert.ok(k.getHakAkses().includes('presensi:mandiri'));
  assert.ok(!k.getHakAkses().includes('hrd:approval'));
  assert.ok(h.getHakAkses().includes('hrd:approval'));
});

test('PBO Composition & Exception: PengaturanSistem *-- GeofenceZona validasi radius & fake GPS', () => {
  const sistem = new PengaturanSistem({
    kantorLat: -6.2185,
    kantorLng: 106.8024,
    radiusMeter: 15,
    kebijakan: 'wfo_ketat'
  });

  const ok = sistem.validasiLokasiKaryawan(-6.21851, 106.80241, false);
  assert.equal(ok.valid, true);
  assert.ok(ok.jarakMeter <= 15);

  assert.throws(() => sistem.validasiLokasiKaryawan(-6.2195, 106.8035, false), DiluarRadiusGeofenceError);
  assert.throws(() => sistem.validasiLokasiKaryawan(-6.2185, 106.8024, true), MockLocationTerdeteksiError);
});

test('PBO Polymorphism Pengajuan & Association AdminHRD.prosesApproval', () => {
  const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const cuti = new CutiTahunan({
    id: 'lv1',
    employeeId: 'e1',
    tglMulai: futureDate,
    tglSelesai: futureDate,
    durasiHari: 2,
    alasan: 'Acara keluarga besar',
    sisaKuotaSaatIni: 10,
    minHariH: 3
  });
  assert.equal(cuti.validasiSyarat(), true);
  assert.equal(cuti.hitungDampakKuota(), 2);

  const sakitTanpaSkd = new IzinSakitSKD({
    employeeId: 'e1',
    tglMulai: futureDate,
    tglSelesai: futureDate,
    durasiHari: 2,
    alasan: 'Demam tinggi dua hari'
  });
  assert.throws(() => sakitTanpaSkd.validasiSyarat(), ValidasiInputError);

  const izinKhusus = new IzinKhusus({
    employeeId: 'e1',
    tglMulai: futureDate,
    tglSelesai: futureDate,
    durasiHari: 1,
    alasan: 'Mengurus dokumen resmi'
  });
  assert.equal(izinKhusus.validasiSyarat(), true);
  assert.equal(izinKhusus.hitungDampakKuota(), 0);

  const koreksi = new KoreksiPresensi({
    employeeId: 'e1',
    tglMulai: futureDate,
    tglSelesai: futureDate,
    alasan: 'Lupa clock out karena lembur',
    jamAktual: '08:00 - 20:00 WIB',
    jamLembur: 3
  });
  assert.equal(koreksi.validasiSyarat(), true);

  const hrd = new AdminHRD({ id: 'h1', nip: '2510511150', nama: 'Sinta', email: 's@attendify.id' });
  hrd.prosesApproval(cuti, true, 'Disetujui untuk 2 hari');
  assert.equal(cuti.status, 'disetujui');
});

test('PBO Collection & Interface: RekapLaporan & Divisi Aggregation', () => {
  const div = new Divisi({ id: 'd1', kode: 'DIV-IT', nama: 'IT Development', kapasitasKursi: 10 });
  const k = new Karyawan({ id: 'e1', nip: '2510511163', nama: 'Rafiansyah', email: 'r@attendify.id' });
  div.tambahAnggota(k);
  assert.equal(div.getPersentaseTerisi(), 10);

  const rekap = new RekapLaporan('2026-10', 22);
  rekap.daftarkanDivisi(div);
  rekap.tambahBaris({
    nip: '2510511163',
    nama: 'Rafiansyah',
    divisi: 'IT Development',
    hadirHari: 20,
    terlambatKali: 1,
    izinHari: 0,
    totalJam: 170
  });
  const excel = rekap.exportToExcel();
  assert.equal(excel.rows.length, 2); // 1 baris karyawan + 1 baris ringkasan TOTAL/RATA-RATA
  assert.equal(rekap.exportToPDF().format, 'pdf');
});

test('AuthService HMAC Token Sign & Verify + AttendanceService Clock-In/Out Mocked Repo', async () => {
  const token = AuthService.signToken({ sub: 'emp-1', nip: '2510511163', role: 'karyawan' });
  const decoded = AuthService.verifyLocalToken(token);
  assert.equal(decoded.sub, 'emp-1');

  const stored = [];
  const fakeAttendanceRepo = {
    async findTodayByEmployee() { return stored[0] || null; },
    async findByEmployee() { return stored; },
    async create(p) { const row = { id: 'att-1', ...p }; stored.push(row); return row; },
    async update(_id, p) { Object.assign(stored[0], p); return stored[0]; }
  };
  const fakeConfigRepo = {
    async getSingleton() {
      return {
        nama_lokasi: 'Menara Digital Lt. 4',
        kantor_lat: -6.2185,
        kantor_lng: 106.8024,
        radius_meter: 15,
        kebijakan_geofence: 'wfo_ketat',
        batas_tepat_waktu: '08:15:00'
      };
    }
  };

  const service = new AttendanceService(fakeAttendanceRepo, fakeConfigRepo);
  const clockInRow = await service.clockIn(
    { id: 'emp-1', division: { kebijakan_presensi: 'wfo_ketat' } },
    { lat: -6.21851, lng: 106.80241, isMockLocation: false }
  );
  assert.equal(clockInRow.employee_id, 'emp-1');

  const clockOutRow = await service.clockOut({ id: 'emp-1' }, { lat: -6.21851, lng: 106.80241 });
  assert.ok(clockOutRow.clock_out);
});

test('Integrasi 3 Mode HRD (WFO, Hybrid dengan konfirmasi HRD, dan WFH)', async () => {
  const outsideCoords = { lat: -6.225, lng: 106.81 };
  let activePolicy = 'darurat_wfh';
  let hybridRow = null;
  let storedAttendance = null;

  const fakeAttendanceRepo = {
    async findTodayByEmployee() { return storedAttendance; },
    async findByEmployee() { return storedAttendance ? [storedAttendance] : []; },
    async create(p) { storedAttendance = { id: 'att-m', ...p }; return storedAttendance; },
    async update(_id, p) { Object.assign(storedAttendance, p); return storedAttendance; }
  };
  const fakeConfigRepo = {
    async getSingleton() {
      return {
        nama_lokasi: 'Menara Digital Lt. 4',
        kantor_lat: -6.2185,
        kantor_lng: 106.8024,
        radius_meter: 15,
        kebijakan_geofence: activePolicy,
        batas_tepat_waktu: '08:15:00'
      };
    }
  };
  const fakeLeaveRepo = {
    async findTodayHybridPermission() { return hybridRow; },
    async create(p) { hybridRow = { id: 'hyb-1', ...p }; return hybridRow; }
  };

  const service = new AttendanceService(fakeAttendanceRepo, fakeConfigRepo, {}, fakeLeaveRepo);

  // 1. Mode WFH dari HRD -> bebas radius kantor otomatis diterima
  const wfhStatus = await service.getTodayStatus('emp-1');
  assert.equal(wfhStatus.activeMode, 'wfh');
  const wfhIn = await service.clockIn({ id: 'emp-1' }, outsideCoords);
  assert.match(wfhIn.lokasi_label, /WFH/i);

  // 2. Mode Hybrid belum ada pengajuan -> presensi luar kantor DITOLAK
  storedAttendance = null;
  activePolicy = 'hybrid_dinas_luar';
  const hybStatus = await service.getTodayStatus('emp-1');
  assert.equal(hybStatus.activeMode, 'hybrid');
  await assert.rejects(() => service.clockIn({ id: 'emp-1' }, outsideCoords), AksesDitolakError);

  // 3. Karyawan ajukan Hybrid (status masih menunggu) -> tetap DITOLAK sebelum konfirmasi HRD
  await service.requestHybridPermission({ id: 'emp-1' }, { tipe: 'HYBRID_DINAS', alasan: 'Kunjungan klien luar kantor' });
  assert.equal(hybridRow.status, 'menunggu');
  await assert.rejects(() => service.clockIn({ id: 'emp-1' }, outsideCoords), AksesDitolakError);

  // 4. HRD mengonfirmasi (status = disetujui) -> presensi luar kantor DITERIMA
  hybridRow.status = 'disetujui';
  const hybIn = await service.clockIn({ id: 'emp-1' }, outsideCoords);
  assert.equal(hybIn.status, 'dinas_luar');
  assert.match(hybIn.lokasi_label, /Terkonfirmasi HRD/i);

  // 5. Mode WFO Ketat -> presensi luar kantor DITOLAK oleh Geofence
  storedAttendance = null;
  activePolicy = 'wfo_ketat';
  await assert.rejects(() => service.clockIn({ id: 'emp-1' }, outsideCoords), DiluarRadiusGeofenceError);
});

test('LeaveService kuota tidak cukup melempar KuotaCutiTidakCukupError', async () => {
  const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const endDate = new Date(Date.now() + 11 * 86400000).toISOString().slice(0, 10);
  const service = new LeaveService(
    { async create(p) { return p; } },
    {},
    { async getSingleton() { return { min_hari_pengajuan_cuti: 3 }; } }
  );

  await assert.rejects(
    () =>
      service.submitRequest(
        { id: 'emp-1', nip: '2510511163', kuota_cuti_tahunan: 12, kuota_cuti_terpakai: 10 },
        { kategori: 'cuti', tglMulai: futureDate, tglSelesai: endDate, alasan: 'Liburan panjang sekali' }
      ),
    KuotaCutiTidakCukupError
  );
});

test('HTTP API Server /api/health & Auth Guard 401/403', async () => {
  process.env.NODE_ENV = 'test';
  const serverWrapper = new AttendifyServer(0);
  const httpServer = serverWrapper.start();
  const { port } = httpServer.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'online');

    const unauthRes = await fetch(`http://127.0.0.1:${port}/api/attendances/today`);
    assert.equal(unauthRes.status, 401);
  } finally {
    httpServer.close();
  }
});

test('AuthService Keamanan Sesi: Portal Role Guard & Logout Token Revocation', async () => {
  const empRow = {
    id: 'emp-guard-1',
    nip: '2510511163',
    nama: 'Rafiansyah S.',
    email: 'rafiansyah@attendify.id',
    role: 'karyawan',
    status_akun: 'aktif',
    kuota_cuti_tahunan: 12,
    kuota_cuti_terpakai: 2
  };
  const mockRepo = {
    async findByEmail() { return empRow; },
    async findByNip() { return empRow; },
    async findByIdWithDivision() { return empRow; }
  };
  const auth = new AuthService(mockRepo);

  // Karyawan tidak boleh masuk dari portal Admin HRD
  await assert.rejects(
    () => auth.login('rafiansyah@attendify.id', 'attendify123', { portal: 'hrd' }),
    AksesDitolakError
  );

  // Login normal di portal karyawan berhasil, lalu logout mencabut token
  const { token } = await auth.login('rafiansyah@attendify.id', 'attendify123', { portal: 'karyawan', rememberMe: false });
  const resolved = await auth.resolveTokenToUser(token);
  assert.equal(resolved.pengguna.nip, '2510511163');

  auth.logout(token);
  await assert.rejects(() => auth.resolveTokenToUser(token), AutentikasiGagalError);
});

test('AuthService Supabase Auth: Forgot/Reset Password 15 Menit (Single-Use) & Change Password', async () => {
  const empRow = {
    id: 'emp-auth-1',
    nip: '2510511199',
    nama: 'Budi Santoso',
    email: 'budi@attendify.id',
    role: 'karyawan',
    status_akun: 'aktif',
    auth_user_id: null
  };
  let storedPassword = 'attendify123';

  const mockRepo = {
    async findByEmail() { return empRow; },
    async findByNip() { return empRow; },
    async findByIdWithDivision() { return empRow; },
    async update(_id, patch) {
      Object.assign(empRow, patch);
      return empRow;
    }
  };

  const mockSupabase = () => ({
    admin: {
      auth: {
        admin: {
          async createUser({ password }) {
            storedPassword = password;
            return { data: { user: { id: 'supa-uuid-001' } }, error: null };
          },
          async updateUserById(id, { password }) {
            storedPassword = password;
            return { data: { user: { id } }, error: null };
          },
          async listUsers() { return { data: { users: [] }, error: null }; },
          async generateLink() { return { data: {}, error: null }; }
        }
      }
    },
    createAuthClient() {
      return {
        auth: {
          async signInWithPassword({ password }) {
            return password === storedPassword ? { data: {}, error: null } : { data: null, error: { message: 'Invalid' } };
          }
        }
      };
    }
  });

  const auth = new AuthService(mockRepo, mockSupabase);

  // 1. Minta tautan pemulihan 15 menit
  const reqRes = await auth.requestPasswordReset('2510511199');
  assert.equal(reqRes.expiresInMinutes, 15);
  assert.ok(reqRes.resetToken);

  // 2. Reset password & sinkron otomatis ke Supabase Auth
  const resetRes = await auth.resetPasswordWithToken({
    resetToken: reqRes.resetToken,
    newPassword: 'passwordBaru99',
    confirmPassword: 'passwordBaru99'
  });
  assert.equal(resetRes.supabaseAuthLinked, true);
  assert.equal(empRow.auth_user_id, 'supa-uuid-001');

  // 3. Token reset tidak bisa dipakai dua kali (Single-Use)
  await assert.rejects(
    () => auth.resetPasswordWithToken({ resetToken: reqRes.resetToken, newPassword: 'lain123', confirmPassword: 'lain123' }),
    AutentikasiGagalError
  );

  // 4. Ubah kata sandi dari profil dengan verifikasi password lama di Supabase Auth
  await assert.rejects(
    () => auth.changePassword(empRow, { currentPassword: 'salah', newPassword: 'baru2026', confirmPassword: 'baru2026' }),
    AutentikasiGagalError
  );
  const cpRes = await auth.changePassword(empRow, {
    currentPassword: 'passwordBaru99',
    newPassword: 'baru2026',
    confirmPassword: 'baru2026'
  });
  assert.equal(cpRes.updated, true);
  assert.equal(storedPassword, 'baru2026');
});

test('EmployeeService Buat Karyawan Baru Otomatis Tertaut ke Supabase Auth', async () => {
  let createdRow = null;
  const mockRepo = {
    async findByNip() { return null; },
    async findByEmail() { return null; },
    async create(row) {
      createdRow = { id: 'emp-new-1', ...row };
      return createdRow;
    }
  };
  const mockAuth = {
    async syncEmployeeToSupabaseAuth() {
      return 'supa-new-user-uuid';
    }
  };

  const service = new EmployeeService(mockRepo, mockAuth);
  const res = await service.createEmployee({
    nip: '2510511201',
    nama: 'Nadia Putri',
    email: 'nadia@attendify.id',
    jabatan: 'QA Engineer',
    role: 'karyawan',
    password: 'rahasia123'
  });

  assert.equal(res.auth_user_id, 'supa-new-user-uuid');
  assert.equal(createdRow.email, 'nadia@attendify.id');
});

test('RekapLaporan Payroll Excel + PDF Kop Resmi & LeaveService Attachment Preview', async () => {
  const rekap = new RekapLaporan('2026-10', 22);
  rekap.daftarkanDivisi(new Divisi({ kode: 'DIV-IT', nama: 'IT Development', kapasitasKursi: 15 }));
  rekap.tambahBaris({ nip: '2510511157', nama: 'Kevin Pratama', divisi: 'IT', hadirHari: 21, terlambatKali: 0, izinHari: 1, totalJam: 168 });
  rekap.tambahBaris({ nip: '2510511160', nama: 'Ayu Damayanti', divisi: 'MKT', hadirHari: 19, terlambatKali: 2, izinHari: 1, totalJam: 152 });

  const excel = rekap.exportToExcel();
  assert.equal(excel.headers.includes('Kategori Disiplin'), true);
  assert.equal(excel.rows.length, 3); // 2 karyawan + 1 baris TOTAL/RATA-RATA
  assert.equal(excel.rows[2][1], 'TOTAL / RATA-RATA');

  const pdf = rekap.exportToPDF({
    lokasi: 'Fakultas Ilmu Komputer UPNVJ',
    printedByName: 'Sinta Maharani',
    printedByNip: '2510511150'
  });
  assert.equal(pdf.kop.lokasi, 'Fakultas Ilmu Komputer UPNVJ');
  assert.equal(pdf.penandatangan.nama, 'Sinta Maharani');
  assert.equal(pdf.summary.jumlahKaryawan, 2);

  const leaveSvc = new LeaveService(
    {
      async findById() {
        return {
          id: 'lv-1',
          employee_id: 'emp-1',
          kategori: 'sakit',
          tgl_mulai: '2026-10-24',
          tgl_selesai: '2026-10-25',
          durasi_hari: 2,
          alasan: 'Demam tinggi',
          lampiran_nama: 'skd_kevin.pdf',
          lampiran_url: 'https://example.com/skd_kevin.pdf',
          lampiran_size_kb: 320
        };
      }
    },
    {},
    {}
  );
  const preview = await leaveSvc.getAttachmentPreview('lv-1', { id: 'hrd-1', role: 'hrd' });
  assert.equal(preview.available, true);
  assert.equal(preview.previewType, 'pdf');
  assert.equal(preview.fileName, 'skd_kevin.pdf');
});
