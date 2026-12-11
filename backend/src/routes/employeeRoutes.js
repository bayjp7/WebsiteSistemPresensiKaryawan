import { Router } from 'express';
import { EmployeeController } from '../controllers/EmployeeController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createEmployeeRouter() {
  const router = Router();
  const ctrl = new EmployeeController();

  router.use(AuthMiddleware.authenticate());

  // Karyawan boleh melihat daftar rekan minimal untuk memilih delegasi cuti
  router.get('/', ctrl.list);
  router.post('/', AuthMiddleware.requirePermission('hrd:karyawan:crud'), ctrl.create);
  router.put('/:id', AuthMiddleware.requirePermission('hrd:karyawan:crud'), ctrl.update);
  router.post('/:id/reset-password', AuthMiddleware.requirePermission('hrd:karyawan:crud'), ctrl.resetPassword);

  return router;
}
