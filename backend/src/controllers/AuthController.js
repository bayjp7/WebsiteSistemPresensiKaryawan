import { BaseController } from './BaseController.js';
import { AuthService } from '../services/AuthService.js';

export class AuthController extends BaseController {
  #authService;

  constructor(authService = new AuthService()) {
    super();
    this.#authService = authService;
  }

  login = this.handle(async (req, res) => {
    const { identifier, password } = req.body || {};
    const result = await this.#authService.login(identifier, password);
    return this.ok(res, result, 'Login berhasil.');
  });

  me = this.handle(async (req, res) => {
    const row = req.currentEmployeeRow;
    return this.ok(res, {
      ...req.currentUser.toJSON(),
      division: row.division || null,
      kuotaCutiTahunan: row.kuota_cuti_tahunan,
      kuotaCutiTerpakai: row.kuota_cuti_terpakai,
      statusAkun: row.status_akun
    });
  });

  demoAccounts = this.handle(async (_req, res) => {
    const accounts = await this.#authService.getDemoAccounts();
    return this.ok(res, accounts);
  });
}
