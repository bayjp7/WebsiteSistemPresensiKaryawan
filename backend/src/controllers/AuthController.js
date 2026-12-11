import { BaseController } from './BaseController.js';
import { AuthService } from '../services/AuthService.js';

export class AuthController extends BaseController {
  #authService;

  constructor(authService = new AuthService()) {
    super();
    this.#authService = authService;
  }

  login = this.handle(async (req, res) => {
    const { identifier, password, portal = null, rememberMe = true } = req.body || {};
    const result = await this.#authService.login(identifier, password, { portal, rememberMe });
    return this.ok(res, result, 'Login berhasil.');
  });

  logout = this.handle(async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const result = this.#authService.logout(token);
    return this.ok(res, result, 'Sesi berhasil diakhiri.');
  });

  me = this.handle(async (req, res) => {
    const row = req.currentEmployeeRow;
    return this.ok(res, {
      ...req.currentUser.toJSON(),
      division: row.division || null,
      kuotaCutiTahunan: row.kuota_cuti_tahunan,
      kuotaCutiTerpakai: row.kuota_cuti_terpakai,
      statusAkun: row.status_akun,
      supabaseAuthLinked: Boolean(row.auth_user_id)
    });
  });

  changePassword = this.handle(async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    const result = await this.#authService.changePassword(req.currentEmployeeRow, {
      currentPassword,
      newPassword,
      confirmPassword
    });
    return this.ok(res, result, 'Kata sandi akun berhasil diperbarui di Supabase Auth.');
  });

  forgotPassword = this.handle(async (req, res) => {
    const { identifier } = req.body || {};
    const result = await this.#authService.requestPasswordReset(identifier);
    return this.ok(res, result, 'Tautan pemulihan kata sandi (berlaku 15 menit) telah dibuat.');
  });

  resetPassword = this.handle(async (req, res) => {
    const { resetToken, newPassword, confirmPassword } = req.body || {};
    const result = await this.#authService.resetPasswordWithToken({
      resetToken,
      newPassword,
      confirmPassword
    });
    return this.ok(res, result, 'Kata sandi baru berhasil disimpan. Silakan login kembali.');
  });

  demoAccounts = this.handle(async (_req, res) => {
    const accounts = await this.#authService.getDemoAccounts();
    return this.ok(res, accounts);
  });
}
