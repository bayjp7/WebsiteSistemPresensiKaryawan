import { AuthService } from '../services/AuthService.js';
import { AksesDitolakError, AutentikasiGagalError } from '../exceptions/AppError.js';

/**
 * Middleware OOP untuk Autentikasi JWT & Otorisasi RBAC berbasis `Pengguna.getHakAkses()`.
 */
export class AuthMiddleware {
  static #authService = new AuthService();

  static authenticate() {
    return async (req, _res, next) => {
      try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (!token) {
          throw new AutentikasiGagalError('Silakan login terlebih dahulu (Bearer token kosong).');
        }
        const { pengguna, rawRow } = await AuthMiddleware.#authService.resolveTokenToUser(token);
        req.currentUser = pengguna;
        req.currentEmployeeRow = rawRow;
        next();
      } catch (err) {
        next(err);
      }
    };
  }

  static requireRole(...allowedRoles) {
    return (req, _res, next) => {
      if (!req.currentUser) {
        return next(new AutentikasiGagalError());
      }
      if (!allowedRoles.includes(req.currentUser.role)) {
        return next(new AksesDitolakError('Fitur ini hanya dapat diakses oleh role yang berwenang.'));
      }
      next();
    };
  }

  static requirePermission(permission) {
    return (req, _res, next) => {
      if (!req.currentUser) {
        return next(new AutentikasiGagalError());
      }
      const permissions = req.currentUser.getHakAkses();
      if (!permissions.includes(permission)) {
        return next(new AksesDitolakError(`Hak akses "${permission}" diperlukan.`));
      }
      next();
    };
  }
}
