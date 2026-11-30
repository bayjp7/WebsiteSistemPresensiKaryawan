import crypto from 'node:crypto';
import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { SupabaseConnection } from '../config/SupabaseClient.js';
import { Karyawan } from '../models/Karyawan.js';
import { AdminHRD } from '../models/AdminHRD.js';
import {
  AksesDitolakError,
  AutentikasiGagalError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * Service autentikasi & pemetaan OOP Pengguna (Karyawan / AdminHRD).
 */
export class AuthService {
  #employeeRepo;

  constructor(employeeRepo = new EmployeeRepository()) {
    this.#employeeRepo = employeeRepo;
  }

  static #getSigningSecret() {
    return process.env.JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'attendify-dev-secret';
  }

  /**
   * Factory OOP: mengubah row database `employees` menjadi instance Karyawan atau AdminHRD (Polymorphism).
   */
  static instantiatePengguna(row) {
    if (!row) return null;
    if (row.role === 'hrd') {
      return new AdminHRD({
        id: row.id,
        nip: row.nip,
        nama: row.nama,
        email: row.email,
        levelAdmin: row.jabatan || 'HR Admin Lead'
      });
    }
    const sisaKuota = Math.max(0, (row.kuota_cuti_tahunan ?? 12) - (row.kuota_cuti_terpakai ?? 0));
    return new Karyawan({
      id: row.id,
      nip: row.nip,
      nama: row.nama,
      email: row.email,
      jabatan: row.jabatan || 'Staff',
      tipeIkatan: row.tipe_ikatan || 'tetap',
      kuotaCuti: sisaKuota,
      statusAkun: row.status_akun || 'aktif'
    });
  }

  static signToken(payload, expiresInSeconds = 86400) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'ATTENDIFY' })).toString('base64url');
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
    const signature = crypto
      .createHmac('sha256', AuthService.#getSigningSecret())
      .update(`${header}.${body}`)
      .digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  static verifyLocalToken(token) {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (parsedHeader?.typ !== 'ATTENDIFY') return null;

    const expected = crypto
      .createHmac('sha256', AuthService.#getSigningSecret())
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      throw new AutentikasiGagalError('Sesi login telah berakhir. Silakan masuk kembali.');
    }
    return decoded;
  }

  async login(identifier, password) {
    if (!identifier || !password) {
      throw new ValidasiInputError('NIP/Email dan kata sandi wajib diisi.');
    }

    const cleanId = identifier.trim();
    const row = cleanId.includes('@')
      ? await this.#employeeRepo.findByEmail(cleanId)
      : await this.#employeeRepo.findByNip(cleanId);

    if (!row) {
      throw new AutentikasiGagalError('NIP atau email kantor tidak terdaftar.');
    }
    if (row.status_akun === 'nonaktif') {
      throw new AksesDitolakError('Akun Anda sedang dinonaktifkan. Hubungi Admin HRD.');
    }

    if (row.auth_user_id) {
      const { error } = await SupabaseConnection.getInstance().public.auth.signInWithPassword({
        email: row.email,
        password
      });
      if (error) {
        throw new AutentikasiGagalError('Kata sandi tidak sesuai.');
      }
    } else {
      const demoPassword = process.env.DEMO_DEFAULT_PASSWORD || 'attendify123';
      if (password !== demoPassword && password !== row.nip) {
        throw new AutentikasiGagalError(
          `Kata sandi salah (untuk akun seed awal gunakan "${demoPassword}" atau NIP Anda).`
        );
      }
    }

    const pengguna = AuthService.instantiatePengguna(row);
    const token = AuthService.signToken({
      sub: row.id,
      nip: row.nip,
      email: row.email,
      role: row.role
    });

    return {
      token,
      user: {
        ...pengguna.toJSON(),
        division: row.division || null,
        kuotaCutiTahunan: row.kuota_cuti_tahunan,
        kuotaCutiTerpakai: row.kuota_cuti_terpakai,
        statusAkun: row.status_akun
      }
    };
  }

  async resolveTokenToUser(token) {
    if (!token) {
      throw new AutentikasiGagalError('Token autentikasi tidak ditemukan.');
    }

    let employeeRow = null;
    try {
      const localPayload = AuthService.verifyLocalToken(token);
      if (localPayload?.sub) {
        employeeRow = await this.#employeeRepo.findByIdWithDivision(localPayload.sub);
      }
    } catch (err) {
      if (err instanceof AutentikasiGagalError) throw err;
    }

    if (!employeeRow) {
      const { data, error } = await SupabaseConnection.getInstance().admin.auth.getUser(token);
      if (error || !data?.user) {
        throw new AutentikasiGagalError('Token sesi tidak valid atau sudah kedaluwarsa.');
      }
      employeeRow =
        (await this.#employeeRepo.findByAuthUserId(data.user.id)) ||
        (data.user.email ? await this.#employeeRepo.findByEmail(data.user.email) : null);
    }

    if (!employeeRow) {
      throw new AutentikasiGagalError('Profil karyawan untuk sesi ini tidak ditemukan.');
    }
    if (employeeRow.status_akun === 'nonaktif') {
      throw new AksesDitolakError('Akun Anda berstatus nonaktif.');
    }

    const pengguna = AuthService.instantiatePengguna(employeeRow);
    return { pengguna, rawRow: employeeRow };
  }

  async getDemoAccounts() {
    const all = await this.#employeeRepo.findAllWithDivision();
    return all
      .filter((e) => e.status_akun !== 'nonaktif')
      .slice(0, 6)
      .map((e) => ({
        nip: e.nip,
        nama: e.nama,
        email: e.email,
        role: e.role,
        jabatan: e.jabatan,
        division: e.division?.nama || '-'
      }));
  }
}
