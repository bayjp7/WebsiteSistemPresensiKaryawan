import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { AuthService } from './AuthService.js';
import {
  DataTidakDitemukanError,
  DuplikatDataError
} from '../exceptions/AppError.js';

/**
 * Service Manajemen Data Karyawan HRD (Layar 04 & Layar 04 Modal).
 */
export class EmployeeService {
  #employeeRepo;

  constructor(employeeRepo = new EmployeeRepository()) {
    this.#employeeRepo = employeeRepo;
  }

  async listEmployees({ search = '', divisionId = 'semua', statusAkun = 'semua', tipeIkatan = 'semua' } = {}) {
    const rows = await this.#employeeRepo.findAllWithDivision();
    const term = search.trim().toLowerCase();

    return rows.filter((e) => {
      if (divisionId !== 'semua' && e.division_id !== divisionId) return false;
      if (statusAkun !== 'semua' && e.status_akun !== statusAkun) return false;
      if (tipeIkatan !== 'semua' && e.tipe_ikatan !== tipeIkatan) return false;
      if (term) {
        const hay = `${e.nip} ${e.nama} ${e.email} ${e.jabatan}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  async createEmployee(payload) {
    // Validasi OOP lewat model Pengguna/Karyawan/AdminHRD
    const model = AuthService.instantiatePengguna({
      nip: payload.nip,
      nama: payload.nama,
      email: payload.email,
      role: payload.role || 'karyawan',
      jabatan: payload.jabatan || 'Staff',
      tipe_ikatan: payload.tipeIkatan || 'tetap',
      kuota_cuti_tahunan: Number(payload.kuotaCutiTahunan ?? 12),
      kuota_cuti_terpakai: 0,
      status_akun: payload.statusAkun || 'aktif'
    });

    const existingNip = await this.#employeeRepo.findByNip(model.nip);
    if (existingNip) throw new DuplikatDataError('NIP', model.nip);

    const existingEmail = await this.#employeeRepo.findByEmail(model.email);
    if (existingEmail) throw new DuplikatDataError('Email', model.email);

    return this.#employeeRepo.create({
      nip: model.nip,
      nama: model.nama,
      email: model.email,
      division_id: payload.divisionId || null,
      jabatan: payload.jabatan || 'Staff',
      tipe_ikatan: payload.tipeIkatan || 'tetap',
      role: model.role,
      kuota_cuti_tahunan: Number(payload.kuotaCutiTahunan ?? 12),
      kuota_cuti_terpakai: 0,
      status_akun: payload.statusAkun || 'aktif'
    });
  }

  async updateEmployee(id, payload) {
    const existing = await this.#employeeRepo.findById(id);
    if (!existing) throw new DataTidakDitemukanError('Karyawan', id);

    // Validasi field via model OOP
    const model = AuthService.instantiatePengguna({
      id,
      nip: payload.nip ?? existing.nip,
      nama: payload.nama ?? existing.nama,
      email: payload.email ?? existing.email,
      role: payload.role ?? existing.role,
      jabatan: payload.jabatan ?? existing.jabatan,
      tipe_ikatan: payload.tipeIkatan ?? existing.tipe_ikatan,
      kuota_cuti_tahunan: Number(payload.kuotaCutiTahunan ?? existing.kuota_cuti_tahunan),
      kuota_cuti_terpakai: existing.kuota_cuti_terpakai,
      status_akun: payload.statusAkun ?? existing.status_akun
    });

    return this.#employeeRepo.update(id, {
      nip: model.nip,
      nama: model.nama,
      email: model.email,
      division_id: payload.divisionId !== undefined ? payload.divisionId || null : existing.division_id,
      jabatan: payload.jabatan ?? existing.jabatan,
      tipe_ikatan: payload.tipeIkatan ?? existing.tipe_ikatan,
      role: model.role,
      kuota_cuti_tahunan: Number(payload.kuotaCutiTahunan ?? existing.kuota_cuti_tahunan),
      status_akun: payload.statusAkun ?? existing.status_akun
    });
  }
}
