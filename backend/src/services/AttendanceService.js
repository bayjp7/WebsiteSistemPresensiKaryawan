import { AttendanceRepository } from '../repositories/AttendanceRepository.js';
import { SystemConfigRepository } from '../repositories/SystemConfigRepository.js';
import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { LeaveRequestRepository } from '../repositories/LeaveRequestRepository.js';
import { PengaturanSistem } from '../models/GeofenceZona.js';
import { Presensi } from '../models/Presensi.js';
import {
  AksesDitolakError,
  DataTidakDitemukanError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * Service Presensi & Geofencing Haversine (Layar 02, 02B, 03, 03B).
 * Terintegrasi penuh dengan 3 mode kebijakan HRD: WFO (wfo_ketat), Hybrid (hybrid_dinas_luar), dan WFH (darurat_wfh).
 */
export class AttendanceService {
  #attendanceRepo;
  #configRepo;
  #employeeRepo;
  #leaveRepo;

  constructor(
    attendanceRepo = new AttendanceRepository(),
    configRepo = new SystemConfigRepository(),
    employeeRepo = new EmployeeRepository(),
    leaveRepo = new LeaveRequestRepository()
  ) {
    this.#attendanceRepo = attendanceRepo;
    this.#configRepo = configRepo;
    this.#employeeRepo = employeeRepo;
    this.#leaveRepo = leaveRepo;
  }

  static getJakartaDateParts(date = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
    return {
      tanggalIso: `${parts.year}-${parts.month}-${parts.day}`,
      hour: Number(parts.hour === '24' ? 0 : parts.hour),
      minute: Number(parts.minute)
    };
  }

  static mapPolicyToMode(kebijakan) {
    if (kebijakan === 'darurat_wfh') return 'wfh';
    if (kebijakan === 'hybrid_dinas_luar') return 'hybrid';
    return 'wfo';
  }

  async #buildPengaturanSistem() {
    const cfg = await this.#configRepo.getSingleton();
    return {
      cfg,
      pengaturan: new PengaturanSistem({
        namaLokasi: cfg?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ',
        kantorLat: cfg?.kantor_lat ?? -6.316082,
        kantorLng: cfg?.kantor_lng ?? 106.7949605,
        radiusMeter: cfg?.radius_meter ?? 15.0,
        kebijakan: cfg?.kebijakan_geofence || 'wfo_ketat'
      })
    };
  }

  async getTodayStatus(employeeId) {
    const { tanggalIso } = AttendanceService.getJakartaDateParts();
    const [{ cfg }, todayRow, recentRows, hybridPermission] = await Promise.all([
      this.#buildPengaturanSistem(),
      this.#attendanceRepo.findTodayByEmployee(employeeId, tanggalIso),
      this.#attendanceRepo.findByEmployee(employeeId, { limit: 5 }),
      this.#leaveRepo.findTodayHybridPermission
        ? this.#leaveRepo.findTodayHybridPermission(employeeId, tanggalIso)
        : Promise.resolve(null)
    ]);

    return {
      tanggal: tanggalIso,
      activeMode: AttendanceService.mapPolicyToMode(cfg?.kebijakan_geofence),
      config: cfg,
      hybridPermission,
      today: todayRow,
      recent: recentRows
    };
  }

  async requestHybridPermission(employeeRow, { tipe = 'HYBRID_DINAS', alasan = '' }) {
    if (!['HYBRID_DINAS', 'HYBRID_WFH'].includes(tipe)) {
      throw new ValidasiInputError('Pilihan izin Hybrid harus Dinas Luar (HYBRID_DINAS) atau Dari Rumah (HYBRID_WFH).');
    }
    if (!alasan || alasan.trim().length < 5) {
      throw new ValidasiInputError('Alasan atau lokasi tugas Hybrid minimal 5 karakter.');
    }

    const { cfg } = await this.#buildPengaturanSistem();
    if (cfg?.kebijakan_geofence !== 'hybrid_dinas_luar') {
      throw new ValidasiInputError(
        'Pengajuan izin mode Hybrid hanya diperlukan saat kebijakan sistem HRD berada pada mode Hybrid.'
      );
    }

    const { tanggalIso } = AttendanceService.getJakartaDateParts();
    const existing = await this.#leaveRepo.findTodayHybridPermission(employeeRow.id, tanggalIso);
    if (existing && existing.status === 'menunggu') {
      throw new ValidasiInputError('Anda sudah memiliki pengajuan izin Hybrid hari ini yang menunggu konfirmasi HRD.');
    }
    if (existing && existing.status === 'disetujui') {
      throw new ValidasiInputError('Izin mode Hybrid Anda hari ini sudah dikonfirmasi oleh HRD.');
    }

    const label = tipe === 'HYBRID_WFH' ? '[Mode Hybrid - WFH/Rumah]' : '[Mode Hybrid - Dinas Luar]';
    return this.#leaveRepo.create({
      employee_id: employeeRow.id,
      kategori: 'izin',
      tgl_mulai: tanggalIso,
      tgl_selesai: tanggalIso,
      durasi_hari: 1,
      jam_aktual: tipe,
      alasan: `${label} ${alasan.trim()}`,
      status: 'menunggu'
    });
  }

  async clockIn(employeeRow, { lat, lng, isMockLocation = false, akurasiGps = 3.0, catatan = '' }) {
    if (lat === undefined || lng === undefined || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) {
      throw new ValidasiInputError('Koordinat GPS perangkat (latitude & longitude) wajib aktif dan terbaca.');
    }

    const { tanggalIso, hour, minute } = AttendanceService.getJakartaDateParts();
    const existing = await this.#attendanceRepo.findTodayByEmployee(employeeRow.id, tanggalIso);
    if (existing?.clock_in) {
      throw new ValidasiInputError('Anda sudah melakukan Clock-In hari ini.');
    }

    const { cfg, pengaturan } = await this.#buildPengaturanSistem();
    const kebijakanHrd = pengaturan.kebijakan; // 'wfo_ketat' | 'hybrid_dinas_luar' | 'darurat_wfh'
    const jarakAktual = Number(
      pengaturan.zonaUtama.hitungJarakHaversine(Number(lat), Number(lng)).toFixed(1)
    );
    const dalamRadius = jarakAktual <= pengaturan.zonaUtama.radiusMeter;

    let statusOverride = null;
    let lokasiLabel = cfg?.nama_lokasi || 'Fakultas Ilmu Komputer UPNVJ';

    if (kebijakanHrd === 'darurat_wfh') {
      // Mode WFH otomatis dari HRD: bebas radius kantor menggunakan GPS perangkat
      lokasiLabel = 'WFH (Mode WFH Aktif dari HRD)';
    } else if (kebijakanHrd === 'hybrid_dinas_luar') {
      if (!dalamRadius) {
        // Di luar radius kantor pada mode Hybrid: WAJIB sudah dikonfirmasi HRD untuk hari ini
        const hybridPerm = this.#leaveRepo.findTodayHybridPermission
          ? await this.#leaveRepo.findTodayHybridPermission(employeeRow.id, tanggalIso)
          : null;

        if (!hybridPerm) {
          throw new AksesDitolakError(
            'Presensi GPS di luar kantor ditolak: pada mode Hybrid, Anda harus mengajukan izin Dinas Luar / WFH dan menunggu konfirmasi HRD terlebih dahulu.'
          );
        }
        if (hybridPerm.status === 'menunggu') {
          throw new AksesDitolakError(
            'Presensi GPS di luar kantor belum dapat diterima karena izin mode Hybrid Anda masih menunggu konfirmasi HRD.'
          );
        }
        if (hybridPerm.status !== 'disetujui') {
          throw new AksesDitolakError(
            'Presensi GPS di luar kantor ditolak karena izin mode Hybrid Anda hari ini ditolak oleh HRD.'
          );
        }

        statusOverride = 'dinas_luar';
        lokasiLabel =
          hybridPerm.jam_aktual === 'HYBRID_WFH'
            ? 'Hybrid — WFH / Rumah (Terkonfirmasi HRD)'
            : 'Hybrid — Dinas Luar (Terkonfirmasi HRD)';
      } else {
        pengaturan.validasiLokasiKaryawan(Number(lat), Number(lng), Boolean(isMockLocation));
      }
    } else {
      // Mode WFO Ketat: wajib berada di dalam radius kantor
      pengaturan.validasiLokasiKaryawan(Number(lat), Number(lng), Boolean(isMockLocation));
    }

    const [batasJam, batasMenit] = String(cfg?.batas_tepat_waktu || '08:15:00')
      .split(':')
      .map(Number);

    const presensi = new Presensi({
      employeeId: employeeRow.id,
      jarakMeter: jarakAktual
    });

    const now = new Date();
    const menitMasuk = hour * 60 + minute;
    const menitBatas = batasJam * 60 + batasMenit;
    presensi.catatMasuk(now, batasJam, batasMenit);

    const statusAkhir = statusOverride || presensi.status;
    const keterlambatanMenit = statusAkhir === 'terlambat' ? Math.max(0, menitMasuk - menitBatas) : 0;

    return this.#attendanceRepo.create({
      kode_sesi: presensi.kodeSesi,
      employee_id: employeeRow.id,
      tanggal: tanggalIso,
      clock_in: now.toISOString(),
      lat: Number(lat),
      lng: Number(lng),
      jarak_meter: jarakAktual,
      akurasi_gps_meter: Number(akurasiGps || 3.0),
      is_mock_location: Boolean(isMockLocation),
      lokasi_label: lokasiLabel,
      status: statusAkhir,
      keterlambatan_menit: keterlambatanMenit,
      catatan_karyawan: catatan || null
    });
  }

  async clockOut(employeeRow, { lat, lng, isMockLocation = false }) {
    const { tanggalIso } = AttendanceService.getJakartaDateParts();
    const existing = await this.#attendanceRepo.findTodayByEmployee(employeeRow.id, tanggalIso);
    if (!existing || !existing.clock_in) {
      throw new ValidasiInputError('Anda belum melakukan Clock-In hari ini.');
    }
    if (existing.clock_out) {
      throw new ValidasiInputError('Anda sudah melakukan Clock-Out hari ini.');
    }

    const { pengaturan } = await this.#buildPengaturanSistem();
    const kebijakanHrd = pengaturan.kebijakan;

    if (
      lat !== undefined &&
      lng !== undefined &&
      kebijakanHrd !== 'darurat_wfh' &&
      existing.status !== 'dinas_luar'
    ) {
      if (kebijakanHrd === 'hybrid_dinas_luar') {
        const jarak = pengaturan.zonaUtama.hitungJarakHaversine(Number(lat), Number(lng));
        if (jarak > pengaturan.zonaUtama.radiusMeter) {
          const hybridPerm = this.#leaveRepo.findTodayHybridPermission
            ? await this.#leaveRepo.findTodayHybridPermission(employeeRow.id, tanggalIso)
            : null;
          if (!hybridPerm || hybridPerm.status !== 'disetujui') {
            throw new AksesDitolakError(
              'Clock-Out di luar kantor pada mode Hybrid memerlukan konfirmasi izin dari HRD.'
            );
          }
        }
      } else {
        pengaturan.validasiLokasiKaryawan(Number(lat), Number(lng), Boolean(isMockLocation));
      }
    }

    const presensi = new Presensi({
      id: existing.id,
      kodeSesi: existing.kode_sesi,
      employeeId: existing.employee_id,
      clockIn: existing.clock_in,
      jarakMeter: existing.jarak_meter,
      status: existing.status
    });
    const now = new Date();
    presensi.catatPulang(now);

    return this.#attendanceRepo.update(existing.id, {
      clock_out: now.toISOString()
    });
  }

  async getMyHistory(employeeId, filters) {
    return this.#attendanceRepo.findByEmployee(employeeId, filters);
  }

  async getMonitoringDashboard({ tanggal = null, status = null, divisionId = null } = {}) {
    const targetDate = tanggal || AttendanceService.getJakartaDateParts().tanggalIso;
    const [{ cfg }, logs, employees, pendingLeaves, pendingHybridRequests] = await Promise.all([
      this.#buildPengaturanSistem(),
      this.#attendanceRepo.findMonitoring({ tanggal: tanggal || null, status, divisionId, limit: 120 }),
      this.#employeeRepo.findAllWithDivision(),
      this.#leaveRepo.findAllWithRelations({ status: 'menunggu' }),
      this.#leaveRepo.findPendingHybridRequests
        ? this.#leaveRepo.findPendingHybridRequests()
        : Promise.resolve([])
    ]);

    const todayLogs = logs.filter((l) => l.tanggal === targetDate);
    const activeEmployees = employees.filter((e) => e.status_akun !== 'nonaktif');

    const kpi = {
      tanggalReferensi: targetDate,
      kebijakanAktif: cfg?.kebijakan_geofence || 'wfo_ketat',
      modeAktif: AttendanceService.mapPolicyToMode(cfg?.kebijakan_geofence),
      totalKaryawanAktif: activeEmployees.length,
      tepatWaktu: todayLogs.filter((l) => l.status === 'tepat_waktu').length,
      terlambat: todayLogs.filter((l) => l.status === 'terlambat').length,
      dinasLuar: todayLogs.filter((l) => l.status === 'dinas_luar').length,
      sedangCuti: activeEmployees.filter((e) => e.status_akun === 'cuti').length,
      pengajuanMenunggu: pendingLeaves.length,
      hybridMenunggu: pendingHybridRequests.length
    };

    return { kpi, config: cfg, logs, pendingHybridRequests };
  }

  async verifyAttendance(adminHrd, attendanceId, { keputusan, catatan = '' }) {
    const existing = await this.#attendanceRepo.findById(attendanceId);
    if (!existing) {
      throw new DataTidakDitemukanError('Log Presensi', attendanceId);
    }

    const presensi = new Presensi({
      id: existing.id,
      kodeSesi: existing.kode_sesi,
      employeeId: existing.employee_id,
      clockIn: existing.clock_in,
      clockOut: existing.clock_out,
      jarakMeter: existing.jarak_meter,
      status: existing.status,
      catatanHrd: existing.catatan_hrd || ''
    });

    // PBO P13: Association AdminHRD memverifikasi Presensi
    const hasil = adminHrd.verifikasiPresensi(presensi, keputusan, catatan);

    return this.#attendanceRepo.update(attendanceId, {
      status: hasil.status,
      catatan_hrd: hasil.catatanHrd || null,
      verified_by: adminHrd.id
    });
  }
}
