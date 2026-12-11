import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminHRD } from '../src/models/AdminHRD.js';
import { DivisionService } from '../src/services/DivisionService.js';
import { SystemConfigService } from '../src/services/SystemConfigService.js';
import { ReportService } from '../src/services/ReportService.js';
import { LeaveService } from '../src/services/LeaveService.js';
import {
  DuplikatDataError,
  LampiranSkdWajibError,
  ValidasiInputError
} from '../src/exceptions/AppError.js';
import { AttendifyServer } from '../src/app.js';

test('Integrasi DivisionService: Aggregation Divisi o-- Karyawan & Validasi Kode Duplikat', async () => {
  const divisionsDb = [
    { id: 'div-it', kode: 'DIV-IT', nama: 'IT - Development', kapasitas_kursi: 10, kebijakan_presensi: 'wfo_ketat' }
  ];
  const employeesDb = [
    { id: 'e1', nip: '2510511157', nama: 'Kevin Pratama', email: 'kevin@attendify.id', role: 'karyawan', division_id: 'div-it', jabatan: 'Lead', status_akun: 'aktif' },
    { id: 'e2', nip: '2510511140', nama: 'Bayu Aji', email: 'bayu@attendify.id', role: 'karyawan', division_id: 'div-it', jabatan: 'Backend', status_akun: 'aktif' },
    { id: 'e3', nip: '2510511199', nama: 'Nonaktif User', email: 'na@attendify.id', role: 'karyawan', division_id: 'div-it', jabatan: 'Staff', status_akun: 'nonaktif' }
  ];

  const divRepo = {
    async findAllOrdered() { return divisionsDb; },
    async findByKode(kode) { return divisionsDb.find((d) => d.kode === kode) || null; },
    async findById(id) { return divisionsDb.find((d) => d.id === id) || null; },
    async create(row) {
      const created = { id: `div-${divisionsDb.length + 1}`, ...row };
      divisionsDb.push(created);
      return created;
    },
    async update(id, patch) {
      const idx = divisionsDb.findIndex((d) => d.id === id);
      divisionsDb[idx] = { ...divisionsDb[idx], ...patch };
      return divisionsDb[idx];
    }
  };
  const empRepo = {
    async findAllWithDivision() { return employeesDb; }
  };

  const svc = new DivisionService(divRepo, empRepo);
  const list = await svc.listDivisionsWithCapacity();
  assert.equal(list.length, 1);
  assert.equal(list[0].jumlahAnggota, 2); // Hanya karyawan aktif
  assert.equal(list[0].persentaseTerisi, 20);

  await assert.rejects(
    () => svc.createDivision({ kode: 'div-it', nama: 'Duplikat IT', kapasitasKursi: 5 }),
    DuplikatDataError
  );

  const created = await svc.createDivision({ kode: 'div-qa', nama: 'Quality Assurance', kapasitasKursi: 8 });
  assert.equal(created.kode, 'DIV-QA');
});

test('Integrasi SystemConfigService: Composition PengaturanSistem *-- GeofenceZona & Validasi Radius', async () => {
  let cfgDb = {
    id: 1,
    nama_lokasi: 'Fakultas Ilmu Komputer UPNVJ',
    kantor_lat: -6.316082,
    kantor_lng: 106.7949605,
    radius_meter: 15,
    kebijakan_geofence: 'wfo_ketat'
  };

  const cfgRepo = {
    async getSingleton() { return cfgDb; },
    async updateSingleton(patch) {
      cfgDb = { ...cfgDb, ...patch };
      return cfgDb;
    }
  };

  const svc = new SystemConfigService(cfgRepo);
  const admin = new AdminHRD({ id: 'hrd-1', nip: '2510511150', nama: 'Sinta', email: 'sinta@attendify.id' });

  // Radius <= 0 ditolak oleh encapsulation setter GeofenceZona
  await assert.rejects(
    () => svc.updateConfig(admin, { radiusMeter: 0 }),
    ValidasiInputError
  );

  const updated = await svc.updateConfig(admin, {
    radiusMeter: 50,
    kebijakanGeofence: 'hybrid_dinas_luar'
  });
  assert.equal(updated.radius_meter, 50);
  assert.equal(updated.kebijakan_geofence, 'hybrid_dinas_luar');
});

test('Integrasi ReportService: Agregasi Map/Set, Payroll Excel & PDF Kop Resmi', async () => {
  const recapRepo = {
    async findMonthlyRecap() {
      return [
        { nip: '2510511140', nama: 'Bayu Aji', division_kode: 'DIV-IT', division_nama: 'IT - Development', periode_bulan: '2026-10-01', total_hadir_hari: 20, total_terlambat_kali: 1, total_jam_kerja: 168 },
        { nip: '2510511147', nama: 'Ainul Rafi', division_kode: 'DIV-FIN', division_nama: 'Finance', periode_bulan: '2026-10-01', total_hadir_hari: 22, total_terlambat_kali: 0, total_jam_kerja: 176 }
      ];
    }
  };
  const divRepo = {
    async findAllOrdered() {
      return [
        { id: 'd1', kode: 'DIV-IT', nama: 'IT - Development', kapasitas_kursi: 15 },
        { id: 'd2', kode: 'DIV-FIN', nama: 'Finance', kapasitas_kursi: 10 }
      ];
    }
  };
  const leaveRepo = {
    async findAllWithRelations() {
      return [
        { tgl_mulai: '2026-10-12', durasi_hari: 2, status: 'disetujui', employee: { nip: '2510511140' } }
      ];
    }
  };
  const cfgRepo = {
    async getSingleton() {
      return {
        nama_lokasi: 'Fakultas Ilmu Komputer UPNVJ',
        alamat_lengkap: 'Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan'
      };
    }
  };

  const svc = new ReportService(recapRepo, divRepo, leaveRepo, cfgRepo);
  const summary = await svc.getRecapSummary({ periode: '2026-10', hariKerjaEfektif: 22 });
  assert.equal(summary.jumlahKaryawan, 2);
  assert.equal(summary.totalDivisi, 2);
  assert.equal(summary.baris.find((r) => r.nip === '2510511140').izinHari, 2);

  const excel = await svc.exportExcel({ periode: '2026-10' });
  assert.equal(excel.rows.length, 3); // 2 karyawan + 1 baris TOTAL

  const pdf = await svc.exportPDF({ periode: '2026-10' }, { nama: 'Sinta Maharani', nip: '2510511150', jabatan: 'HR Admin Lead' });
  assert.equal(pdf.kop.lokasi, 'Fakultas Ilmu Komputer UPNVJ');
  assert.equal(pdf.penandatangan.nama, 'Sinta Maharani');
});

test('Integrasi LeaveService: Validasi SKD > 1 Hari & Pemotongan Kuota Cuti saat Approval HRD', async () => {
  const empRecord = {
    id: 'emp-1',
    nip: '2510511157',
    nama: 'Rafiansyah',
    email: 'rafi@attendify.id',
    kuota_cuti_tahunan: 12,
    kuota_cuti_terpakai: 2
  };
  const requestsDb = [];

  const leaveRepo = {
    async create(row) {
      const saved = { id: `lv-${requestsDb.length + 1}`, ...row };
      requestsDb.push(saved);
      return saved;
    },
    async findById(id) { return requestsDb.find((r) => r.id === id) || null; },
    async update(id, patch) {
      const idx = requestsDb.findIndex((r) => r.id === id);
      requestsDb[idx] = { ...requestsDb[idx], ...patch };
      return requestsDb[idx];
    }
  };
  const empRepo = {
    async findById() { return empRecord; },
    async update(_id, patch) {
      Object.assign(empRecord, patch);
      return empRecord;
    }
  };
  const cfgRepo = {
    async getSingleton() { return { min_hari_pengajuan_cuti: 3 }; }
  };

  const svc = new LeaveService(leaveRepo, empRepo, cfgRepo);
  const admin = new AdminHRD({ id: 'hrd-1', nip: '2510511150', nama: 'Sinta', email: 'sinta@attendify.id' });

  // Sakit 2 hari tanpa lampiran SKD wajib ditolak
  await assert.rejects(
    () =>
      svc.submitRequest(empRecord, {
        kategori: 'sakit',
        tglMulai: '2026-12-20',
        tglSelesai: '2026-12-21',
        alasan: 'Demam tinggi rawat jalan'
      }),
    LampiranSkdWajibError
  );

  // Ajukan Cuti Tahunan valid (H+10, durasi 2 hari) → Approve HRD memotong kuota terpakai 2 -> 4
  const start = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const end = new Date(Date.now() + 11 * 86400000).toISOString().slice(0, 10);
  const cuti = await svc.submitRequest(empRecord, {
    kategori: 'cuti',
    tglMulai: start,
    tglSelesai: end,
    alasan: 'Acara keluarga di luar kota'
  });
  assert.equal(cuti.status, 'menunggu');

  const approved = await svc.processApproval(admin, cuti.id, { disetujui: true, catatan: 'Disetujui HRD' });
  assert.equal(approved.status, 'disetujui');
  assert.equal(empRecord.kuota_cuti_terpakai, 4);
});

test('Integrasi HTTP API Server: Validasi Input 400, Route 404 & Guard 401 Seluruh Grup Endpoint', async () => {
  process.env.NODE_ENV = 'test';
  const serverWrapper = new AttendifyServer(0);
  const httpServer = serverWrapper.start();
  const { port } = httpServer.address();
  const base = `http://127.0.0.1:${port}/api`;

  try {
    // 1. Validasi input kosong pada endpoint auth publik -> 400
    const badLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '', password: '' })
    });
    assert.equal(badLogin.status, 400);

    const badForgot = await fetch(`${base}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '' })
    });
    assert.equal(badForgot.status, 400);

    const badReset = await fetch(`${base}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resetToken: 'invalid.token.sig', newPassword: 'password123', confirmPassword: 'password123' })
    });
    assert.equal(badReset.status, 401);

    // 2. Seluruh grup endpoint terproteksi menolak akses tanpa Bearer token -> 401
    const protectedEndpoints = [
      '/auth/me',
      '/attendances/today',
      '/attendances/monitoring',
      '/leaves/my',
      '/employees',
      '/divisions',
      '/reports/recap',
      '/configs'
    ];

    for (const ep of protectedEndpoints) {
      const res = await fetch(`${base}${ep}`);
      assert.equal(res.status, 401, `Endpoint ${ep} seharusnya mengembalikan 401`);
    }

    // 3. Endpoint tidak dikenal -> 404 JSON terstruktur
    const notFound = await fetch(`${base}/tidak-ada-endpoint`);
    assert.equal(notFound.status, 404);
    const nfJson = await notFound.json();
    assert.equal(nfJson.success, false);

    // 4. Root endpoint & Security Headers produksi
    const rootRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(rootRes.headers.get('x-frame-options'), 'SAMEORIGIN');

    // 5. Validasi wildcard CORS origin untuk produksi (Vercel / Render)
    assert.equal(AttendifyServer.isOriginAllowed('https://attendify-app.vercel.app', ['https://*.vercel.app']), true);
    assert.equal(AttendifyServer.isOriginAllowed('https://evil.example.com', ['https://*.vercel.app']), false);
  } finally {
    httpServer.close();
  }
});
