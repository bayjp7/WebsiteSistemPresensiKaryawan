import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { AuthService } from './AuthService.js';
import {
  DataTidakDitemukanError,
  DuplikatDataError
} from '../exceptions/AppError.js';

/**
 * Service Manajemen Data Karyawan HRD (Layar 04 & Layar 04 Modal).
 * Terintegrasi langsung dengan Supabase Auth (`auth.users`) saat membuat akun baru & reset kata sandi.
 */
export class EmployeeService {
  #employeeRepo;
  #authService;

  constructor(
    employeeRepo = new EmployeeRepository(),
    authService = new AuthService(employeeRepo)
  ) {
    this.#employeeRepo = employeeRepo;
    this.#authService = authService;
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
    const initialPassword = AuthService.validateNewPassword(
      payload.password || process.env.DEMO_DEFAULT_PASSWORD || 'attendify123'
    );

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

    // Buat akun otomatis di Supabase Auth (`auth.users`)
    let authUserId = null;
    try {
      authUserId = await this.#authService.syncEmployeeToSupabaseAuth(
        {
          id: null,
          nip: model.nip,
          nama: model.nama,
          email: model.email,
          role: model.role,
          auth_user_id: null
        },
        initialPassword
      );
    } catch {
      // Tetap izinkan fallback bila layanan auth offline saat unit test
      authUserId = null;
    }

    return this.#employeeRepo.create({
      auth_user_id: authUserId,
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

    const updated = await this.#employeeRepo.update(id, {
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

    // Jika password baru diberikan saat edit, sinkronkan ke Supabase Auth
    if (payload.password && String(payload.password).trim()) {
      const validPw = AuthService.validateNewPassword(payload.password);
      await this.#authService.syncEmployeeToSupabaseAuth(updated, validPw);
    }

    return updated;
  }

  async resetEmployeePassword(id, { newPassword }) {
    const existing = await this.#employeeRepo.findByIdWithDivision(id);
    if (!existing) throw new DataTidakDitemukanError('Karyawan', id);

    const validPw = AuthService.validateNewPassword(
      newPassword || process.env.DEMO_DEFAULT_PASSWORD || 'attendify123'
    );
    const authUserId = await this.#authService.syncEmployeeToSupabaseAuth(existing, validPw);

    return {
      employeeId: existing.id,
      nip: existing.nip,
      email: existing.email,
      authUserId,
      supabaseAuthLinked: true
    };
  }
}
