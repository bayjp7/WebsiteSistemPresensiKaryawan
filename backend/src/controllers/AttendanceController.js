import { BaseController } from './BaseController.js';
import { AttendanceService } from '../services/AttendanceService.js';

export class AttendanceController extends BaseController {
  #attendanceService;

  constructor(attendanceService = new AttendanceService()) {
    super();
    this.#attendanceService = attendanceService;
  }

  today = this.handle(async (req, res) => {
    const data = await this.#attendanceService.getTodayStatus(req.currentEmployeeRow.id);
    return this.ok(res, data);
  });

  clockIn = this.handle(async (req, res) => {
    const data = await this.#attendanceService.clockIn(req.currentEmployeeRow, req.body || {});
    return this.ok(res, data, 'Clock-In presensi berhasil dicatat.', 201);
  });

  clockOut = this.handle(async (req, res) => {
    const data = await this.#attendanceService.clockOut(req.currentEmployeeRow, req.body || {});
    return this.ok(res, data, 'Clock-Out presensi berhasil dicatat.');
  });

  requestHybrid = this.handle(async (req, res) => {
    const data = await this.#attendanceService.requestHybridPermission(req.currentEmployeeRow, req.body || {});
    return this.ok(
      res,
      data,
      'Permohonan izin mode Hybrid telah dikirim dan menunggu konfirmasi HRD.',
      201
    );
  });

  myHistory = this.handle(async (req, res) => {
    const { bulan, status, limit } = req.query;
    const data = await this.#attendanceService.getMyHistory(req.currentEmployeeRow.id, {
      bulan: bulan || null,
      status: status || null,
      limit: limit ? Number(limit) : 60
    });
    return this.ok(res, data);
  });

  monitoring = this.handle(async (req, res) => {
    const { tanggal, status, divisionId } = req.query;
    const data = await this.#attendanceService.getMonitoringDashboard({
      tanggal: tanggal || null,
      status: status || null,
      divisionId: divisionId || null
    });
    return this.ok(res, data);
  });

  verify = this.handle(async (req, res) => {
    const data = await this.#attendanceService.verifyAttendance(
      req.currentUser,
      req.params.id,
      req.body || {}
    );
    return this.ok(res, data, 'Status presensi berhasil diverifikasi oleh HRD.');
  });
}
