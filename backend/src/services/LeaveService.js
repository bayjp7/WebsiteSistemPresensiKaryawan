import { LeaveRequestRepository } from '../repositories/LeaveRequestRepository.js';
import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { SystemConfigRepository } from '../repositories/SystemConfigRepository.js';
import { CutiTahunan, IzinKhusus, IzinSakitSKD, KoreksiPresensi } from '../models/SubPengajuan.js';
import { Karyawan } from '../models/Karyawan.js';
import {
  DataTidakDitemukanError,
  LampiranSkdWajibError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * Service Pengajuan Cuti, Sakit SKD, Izin Khusus & Koreksi Presensi (Layar 05, 07, 10).
 * Menggunakan PBO P7 Polymorphism (Dynamic Dispatch) + P13 Association (AdminHRD.prosesApproval).
 */
export class LeaveService {
  #leaveRepo;
  #employeeRepo;
  #configRepo;

  constructor(
    leaveRepo = new LeaveRequestRepository(),
    employeeRepo = new EmployeeRepository(),
    configRepo = new SystemConfigRepository()
  ) {
    this.#leaveRepo = leaveRepo;
    this.#employeeRepo = employeeRepo;
    this.#configRepo = configRepo;
  }

  static calculateDurationDays(tglMulai, tglSelesai) {
    const start = new Date(tglMulai);
    const end = new Date(tglSelesai);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new ValidasiInputError('Format tanggal mulai/selesai tidak valid.');
    }
    if (end < start) {
      throw new ValidasiInputError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
    }
    return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
  }

  /**
   * Factory Polimorfik untuk membuat subclass Pengajuan sesuai kategori.
   */
  #createPengajuanModel(kategori, params) {
    switch (kategori) {
      case 'cuti':
        return new CutiTahunan(params);
      case 'sakit':
        return new IzinSakitSKD(params);
      case 'izin':
        return new IzinKhusus(params);
      case 'koreksi':
      case 'lembur':
        return new KoreksiPresensi(params);
      default:
        throw new ValidasiInputError(`Kategori pengajuan "${kategori}" tidak dikenal.`);
    }
  }

  async submitRequest(employeeRow, payload) {
    const {
      kategori,
      tglMulai,
      tglSelesai,
      alasan,
      delegasiEmployeeId = null,
      jamAktual = '',
      tambahanJamLembur = 0,
      lampiran = null
    } = payload;

    const endDate = tglSelesai || tglMulai;
    const durasiHari = LeaveService.calculateDurationDays(tglMulai, endDate);
    const cfg = await this.#configRepo.getSingleton();

    const sisaKuotaSaatIni = Math.max(
      0,
      (employeeRow.kuota_cuti_tahunan ?? 12) - (employeeRow.kuota_cuti_terpakai ?? 0)
    );

    let lampiranUrl = null;
    let lampiranNama = null;
    let lampiranSizeKb = null;

    if (lampiran?.base64Data && lampiran?.fileName) {
      const cleanBase64 = lampiran.base64Data.includes(',')
        ? lampiran.base64Data.split(',')[1]
        : lampiran.base64Data;
      const buffer = Buffer.from(cleanBase64, 'base64');
      lampiranSizeKb = Math.max(1, Math.round(buffer.length / 1024));
      lampiranNama = lampiran.fileName;
      lampiranUrl = await this.#leaveRepo.uploadAttachment(
        employeeRow.nip,
        lampiran.fileName,
        buffer,
        lampiran.mimeType
      );
    }

    if (kategori === 'sakit' && durasiHari > 1 && !lampiranUrl) {
      throw new LampiranSkdWajibError();
    }

    const model = this.#createPengajuanModel(kategori, {
      employeeId: employeeRow.id,
      tglMulai,
      tglSelesai: endDate,
      durasiHari,
      alasan,
      sisaKuotaSaatIni,
      minHariH: cfg?.min_hari_pengajuan_cuti ?? 3,
      lampiranUrl,
      jamAktual,
      jamLembur: tambahanJamLembur
    });

    // Dynamic dispatch validasi sesuai tipe pengajuan
    model.validasiSyarat();

    return this.#leaveRepo.create({
      employee_id: employeeRow.id,
      kategori,
      tgl_mulai: tglMulai,
      tgl_selesai: endDate,
      durasi_hari: durasiHari,
      jam_aktual: jamAktual || null,
      tambahan_jam_lembur: Number(tambahanJamLembur || 0),
      alasan: model.alasan,
      lampiran_nama: lampiranNama,
      lampiran_url: lampiranUrl,
      lampiran_size_kb: lampiranSizeKb,
      delegasi_employee_id: delegasiEmployeeId || null,
      status: 'menunggu'
    });
  }

  async getMyRequests(employeeId) {
    return this.#leaveRepo.findByEmployee(employeeId);
  }

  async getAllRequests(filters) {
    return this.#leaveRepo.findAllWithRelations(filters);
  }

  async processApproval(adminHrd, requestId, { disetujui, catatan = '' }) {
    const row = await this.#leaveRepo.findById(requestId);
    if (!row) {
      throw new DataTidakDitemukanError('Pengajuan', requestId);
    }
    if (row.status !== 'menunggu') {
      throw new ValidasiInputError(`Pengajuan ini sudah diproses dengan status "${row.status}".`);
    }

    const employeeRow = await this.#employeeRepo.findById(row.employee_id);
    const sisaKuota = Math.max(
      0,
      (employeeRow?.kuota_cuti_tahunan ?? 12) - (employeeRow?.kuota_cuti_terpakai ?? 0)
    );

    const pengajuan = this.#createPengajuanModel(row.kategori, {
      id: row.id,
      employeeId: row.employee_id,
      tglMulai: row.tgl_mulai,
      tglSelesai: row.tgl_selesai,
      durasiHari: row.durasi_hari,
      alasan: row.alasan,
      status: row.status,
      sisaKuotaSaatIni: sisaKuota,
      lampiranUrl: row.lampiran_url,
      jamAktual: row.jam_aktual || '08:00 - 17:00',
      jamLembur: row.tambahan_jam_lembur || 0
    });

    // PBO P13 Association: AdminHRD memproses Pengajuan
    adminHrd.prosesApproval(pengajuan, Boolean(disetujui), catatan || (disetujui ? 'Disetujui HRD' : ''));

    // Jika disetujui dan berdampak ke kuota cuti, validasi & potong via model Karyawan
    const dampakKuota = pengajuan.hitungDampakKuota();
    if (disetujui && dampakKuota > 0 && employeeRow) {
      const karyawan = new Karyawan({
        id: employeeRow.id,
        nip: employeeRow.nip,
        nama: employeeRow.nama,
        email: employeeRow.email,
        kuotaCuti: sisaKuota
      });
      karyawan.kurangiKuotaCuti(dampakKuota);
      await this.#employeeRepo.update(employeeRow.id, {
        kuota_cuti_terpakai: (employeeRow.kuota_cuti_terpakai || 0) + dampakKuota
      });
    }

    return this.#leaveRepo.update(requestId, {
      status: pengajuan.status,
      catatan_approval: pengajuan.catatanApproval,
      approved_by: adminHrd.id,
      approved_at: new Date().toISOString()
    });
  }

  async getAttachmentPreview(requestId, requesterRow) {
    const row = await this.#leaveRepo.findById(requestId);
    if (!row) {
      throw new DataTidakDitemukanError('Pengajuan', requestId);
    }
    if (requesterRow.role !== 'hrd' && row.employee_id !== requesterRow.id) {
      throw new ValidasiInputError('Anda tidak berhak mengakses lampiran pengajuan karyawan lain.');
    }

    const fileName = row.lampiran_nama || (row.lampiran_url ? row.lampiran_url.split('/').pop() : null);
    if (!fileName && !row.lampiran_url) {
      throw new DataTidakDitemukanError('Lampiran', requestId);
    }

    const ext = String(fileName || '').split('.').pop()?.toLowerCase() || '';
    const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext);
    const isPdf = ext === 'pdf';
    const mimeType = isPdf
      ? 'application/pdf'
      : ext === 'png'
        ? 'image/png'
        : isImage
          ? 'image/jpeg'
          : 'application/octet-stream';

    let url = null;
    let available = false;
    let isSeedMetadata = false;

    if (row.lampiran_url) {
      if (row.lampiran_url.startsWith('http')) {
        url = row.lampiran_url;
        available = true;
      } else {
        try {
          url = await this.#leaveRepo.createSignedAttachmentUrl(row.lampiran_url);
          available = Boolean(url);
        } catch {
          available = false;
          isSeedMetadata = true;
        }
      }
    } else {
      isSeedMetadata = true;
    }

    return {
      requestId: row.id,
      fileName: fileName || 'dokumen_lampiran',
      sizeKb: row.lampiran_size_kb || null,
      fileExt: ext,
      mimeType,
      previewType: isImage ? 'image' : isPdf ? 'pdf' : 'file',
      url,
      available,
      isSeedMetadata,
      kategori: row.kategori,
      tglMulai: row.tgl_mulai,
      tglSelesai: row.tgl_selesai,
      durasiHari: row.durasi_hari,
      alasan: row.alasan
    };
  }

  async getAttachmentUrl(requestId, requesterRow) {
    const preview = await this.getAttachmentPreview(requestId, requesterRow);
    return preview.url;
  }
}
