import crypto from 'node:crypto';
import { EmployeeRepository } from '../repositories/EmployeeRepository.js';
import { SupabaseConnection } from '../config/SupabaseClient.js';
import { Karyawan } from '../models/Karyawan.js';
import { AdminHRD } from '../models/AdminHRD.js';
import {
  AksesDitolakError,
  AutentikasiGagalError,
  DataTidakDitemukanError,
  ValidasiInputError
} from '../exceptions/AppError.js';

/**
 * Service autentikasi, integrasi Supabase Auth (auth.users),
 * manajemen kata sandi (Lupa/Reset/Ubah Password), dan pemetaan OOP Pengguna.
 */
export class AuthService {
  static #revokedTokens = new Set(); // PBO P12 Collection Set: daftar token yang sudah logout
  static #usedResetTokens = new Set(); // PBO P12 Collection Set: mencegah penggunaan ulang reset token

  #employeeRepo;
  #supabaseProvider;

  constructor(
    employeeRepo = new EmployeeRepository(),
    supabaseProvider = () => SupabaseConnection.getInstance()
  ) {
    this.#employeeRepo = employeeRepo;
    this.#supabaseProvider = supabaseProvider;
  }

  static #getSigningSecret() {
    return process.env.JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'attendify-dev-secret';
  }

  static #maskEmail(email = '') {
    const [local = '', domain = ''] = String(email).split('@');
    if (!local || !domain) return email;
    const shown = local.slice(0, Math.min(3, local.length));
    return `${shown}${'*'.repeat(Math.max(2, local.length - shown.length))}@${domain}`;
  }

  static validateNewPassword(newPassword, confirmPassword = null) {
    const pw = String(newPassword || '');
    if (pw.length < 6) {
      throw new ValidasiInputError('Kata sandi baru minimal harus 6 karakter.');
    }
    if (pw.length > 72) {
      throw new ValidasiInputError('Kata sandi baru maksimal 72 karakter.');
    }
    if (confirmPassword !== null && pw !== String(confirmPassword)) {
      throw new ValidasiInputError('Konfirmasi kata sandi baru tidak cocok.');
    }
    return pw;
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

  static signToken(payload, expiresInSeconds = 86400, tokenType = 'ATTENDIFY') {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: tokenType })).toString('base64url');
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const jti = crypto.randomBytes(8).toString('hex');
    const body = Buffer.from(JSON.stringify({ ...payload, jti, exp })).toString('base64url');
    const signature = crypto
      .createHmac('sha256', AuthService.#getSigningSecret())
      .update(`${header}.${body}`)
      .digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  static verifyLocalToken(token, expectedType = 'ATTENDIFY') {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;

    let parsedHeader;
    let decoded;
    try {
      parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
      if (parsedHeader?.typ !== expectedType) return null;

      const expected = crypto
        .createHmac('sha256', AuthService.#getSigningSecret())
        .update(`${header}.${body}`)
        .digest('base64url');

      const sigBuf = Buffer.from(sig);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }

      decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    } catch {
      return null;
    }

    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      const msg =
        expectedType === 'ATTENDIFY_RESET'
          ? 'Tautan pemulihan kata sandi sudah kedaluwarsa (batas 15 menit). Silakan minta tautan baru.'
          : 'Sesi login telah berakhir. Silakan masuk kembali.';
      throw new AutentikasiGagalError(msg);
    }
    return decoded;
  }

  /**
   * Mensinkronkan atau membuat akun pada Supabase Auth (`auth.users`) dan mengembalikan `auth_user_id`.
   */
  async syncEmployeeToSupabaseAuth(employeeRow, password) {
    const conn = this.#supabaseProvider();
    const adminAuth = conn?.admin?.auth?.admin;
    if (!adminAuth) {
      throw new ValidasiInputError('Layanan Supabase Auth Admin tidak tersedia.');
    }

    const cleanEmail = String(employeeRow.email || '').trim().toLowerCase();
    const metadata = {
      nip: employeeRow.nip,
      nama: employeeRow.nama,
      role: employeeRow.role
    };

    if (employeeRow.auth_user_id) {
      const { data, error } = await adminAuth.updateUserById(employeeRow.auth_user_id, {
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: metadata
      });
      if (!error && data?.user?.id) {
        return data.user.id;
      }
    }

    const { data: created, error: createErr } = await adminAuth.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: metadata
    });

    if (!createErr && created?.user?.id) {
      if (employeeRow.id) {
        await this.#employeeRepo.update(employeeRow.id, { auth_user_id: created.user.id });
      }
      return created.user.id;
    }

    // Jika email sudah ada di auth.users namun belum tertaut di tabel employees
    const { data: listed } = await adminAuth.listUsers({ perPage: 200 });
    const existingAuth = listed?.users?.find((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (existingAuth?.id) {
      const { error: updErr } = await adminAuth.updateUserById(existingAuth.id, {
        password,
        email_confirm: true,
        user_metadata: metadata
      });
      if (updErr) {
        throw new ValidasiInputError(`Gagal memperbarui akun Supabase Auth: ${updErr.message}`);
      }
      if (employeeRow.id) {
        await this.#employeeRepo.update(employeeRow.id, { auth_user_id: existingAuth.id });
      }
      return existingAuth.id;
    }

    throw new ValidasiInputError(
      `Gagal menyinkronkan akun ke Supabase Auth: ${createErr?.message || 'Kesalahan tidak diketahui'}`
    );
  }

  async #verifyPasswordForEmployee(row, password) {
    if (row.auth_user_id) {
      const conn = this.#supabaseProvider();
      const authClient = typeof conn.createAuthClient === 'function' ? conn.createAuthClient() : conn.public;
      const { error } = await authClient.auth.signInWithPassword({
        email: row.email,
        password
      });
      if (error) {
        throw new AutentikasiGagalError('Kata sandi tidak sesuai.');
      }
      return true;
    }

    const demoPassword = process.env.DEMO_DEFAULT_PASSWORD || 'attendify123';
    if (password !== demoPassword && password !== row.nip) {
      throw new AutentikasiGagalError(
        `Kata sandi salah (untuk akun seed awal gunakan "${demoPassword}" atau NIP Anda).`
      );
    }
    return true;
  }

  async login(identifier, password, { portal = null, rememberMe = true } = {}) {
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
    if (portal === 'hrd' && row.role !== 'hrd') {
      throw new AksesDitolakError(
        'Akun ini berstatus Karyawan dan tidak memiliki akses Panel Admin HRD. Silakan masuk lewat Portal Karyawan.'
      );
    }

    await this.#verifyPasswordForEmployee(row, password);

    const pengguna = AuthService.instantiatePengguna(row);
    const expiresInSeconds = rememberMe ? 86400 : 14400; // 24 jam vs 4 jam
    const token = AuthService.signToken(
      {
        sub: row.id,
        nip: row.nip,
        email: row.email,
        role: row.role
      },
      expiresInSeconds
    );

    return {
      token,
      expiresInSeconds,
      user: {
        ...pengguna.toJSON(),
        division: row.division || null,
        kuotaCutiTahunan: row.kuota_cuti_tahunan,
        kuotaCutiTerpakai: row.kuota_cuti_terpakai,
        statusAkun: row.status_akun,
        supabaseAuthLinked: Boolean(row.auth_user_id)
      }
    };
  }

  logout(token) {
    if (token) {
      AuthService.#revokedTokens.add(token);
    }
    return { loggedOut: true };
  }

  async changePassword(employeeRow, { currentPassword, newPassword, confirmPassword }) {
    if (!currentPassword) {
      throw new ValidasiInputError('Kata sandi saat ini wajib diisi.');
    }
    const validNew = AuthService.validateNewPassword(newPassword, confirmPassword);
    if (currentPassword === validNew) {
      throw new ValidasiInputError('Kata sandi baru tidak boleh sama dengan kata sandi saat ini.');
    }

    await this.#verifyPasswordForEmployee(employeeRow, currentPassword);
    const authUserId = await this.syncEmployeeToSupabaseAuth(employeeRow, validNew);

    return {
      updated: true,
      authUserId,
      supabaseAuthLinked: true
    };
  }

  /**
   * Layar 09 (Langkah 1): Meminta tautan/token pemulihan kata sandi berlaku 15 menit.
   */
  async requestPasswordReset(identifier) {
    if (!identifier || !String(identifier).trim()) {
      throw new ValidasiInputError('Masukkan NIP pegawai atau email kantor terdaftar.');
    }

    const cleanId = String(identifier).trim();
    const row = cleanId.includes('@')
      ? await this.#employeeRepo.findByEmail(cleanId)
      : await this.#employeeRepo.findByNip(cleanId);

    if (!row) {
      throw new DataTidakDitemukanError('Akun pegawai dengan NIP/Email tersebut');
    }
    if (row.status_akun === 'nonaktif') {
      throw new AksesDitolakError('Akun berstatus nonaktif. Hubungi Admin HRD untuk aktivasi ulang.');
    }

    const expiresInSeconds = 15 * 60; // 15 menit sesuai Layar 09 Figma
    const resetToken = AuthService.signToken(
      {
        sub: row.id,
        email: row.email,
        nip: row.nip
      },
      expiresInSeconds,
      'ATTENDIFY_RESET'
    );

    // Opsional: buat juga recovery link resmi di Supabase Auth bila akun sudah tertaut
    let supabaseRecoveryIssued = false;
    if (row.auth_user_id) {
      try {
        const conn = this.#supabaseProvider();
        const { error } = await conn.admin.auth.admin.generateLink({
          type: 'recovery',
          email: row.email
        });
        if (!error) supabaseRecoveryIssued = true;
      } catch {
        // Fallback aman menggunakan token HMAC 15 menit
      }
    }

    return {
      emailMasked: AuthService.#maskEmail(row.email),
      nama: row.nama,
      nip: row.nip,
      expiresInMinutes: 15,
      supabaseRecoveryIssued,
      resetToken
    };
  }

  /**
   * Layar 09 (Langkah 2): Verifikasi token pemulihan 15 menit & simpan kata sandi baru ke Supabase Auth.
   */
  async resetPasswordWithToken({ resetToken, newPassword, confirmPassword }) {
    if (!resetToken) {
      throw new ValidasiInputError('Token pemulihan kata sandi tidak ditemukan.');
    }
    if (AuthService.#usedResetTokens.has(resetToken)) {
      throw new AutentikasiGagalError('Tautan pemulihan sudah pernah digunakan. Silakan minta tautan baru.');
    }

    const payload = AuthService.verifyLocalToken(resetToken, 'ATTENDIFY_RESET');
    if (!payload?.sub) {
      throw new AutentikasiGagalError('Token pemulihan tidak valid.');
    }

    const validNew = AuthService.validateNewPassword(newPassword, confirmPassword);
    const row = await this.#employeeRepo.findByIdWithDivision(payload.sub);
    if (!row) {
      throw new DataTidakDitemukanError('Karyawan');
    }

    const authUserId = await this.syncEmployeeToSupabaseAuth(row, validNew);
    AuthService.#usedResetTokens.add(resetToken);

    return {
      reset: true,
      email: row.email,
      nip: row.nip,
      authUserId,
      supabaseAuthLinked: true
    };
  }

  async resolveTokenToUser(token) {
    if (!token) {
      throw new AutentikasiGagalError('Token autentikasi tidak ditemukan.');
    }
    if (AuthService.#revokedTokens.has(token)) {
      throw new AutentikasiGagalError('Sesi ini sudah keluar (logout). Silakan login kembali.');
    }

    let employeeRow = null;
    try {
      const localPayload = AuthService.verifyLocalToken(token, 'ATTENDIFY');
      if (localPayload?.sub) {
        employeeRow = await this.#employeeRepo.findByIdWithDivision(localPayload.sub);
      }
    } catch (err) {
      if (err instanceof AutentikasiGagalError) throw err;
    }

    if (!employeeRow) {
      const conn = this.#supabaseProvider();
      const { data, error } = await conn.admin.auth.getUser(token);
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
        division: e.division?.nama || '-',
        supabaseAuthLinked: Boolean(e.auth_user_id)
      }));
  }
}
