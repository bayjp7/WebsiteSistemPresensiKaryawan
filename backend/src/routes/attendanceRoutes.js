import { Router } from 'express';
import { AttendanceController } from '../controllers/AttendanceController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createAttendanceRouter() {
  const router = Router();
  const ctrl = new AttendanceController();

  router.use(AuthMiddleware.authenticate());

  router.get('/today', ctrl.today);
  router.post('/clock-in', AuthMiddleware.requirePermission('presensi:mandiri'), ctrl.clockIn);
  router.post('/clock-out', AuthMiddleware.requirePermission('presensi:mandiri'), ctrl.clockOut);
  router.post('/hybrid-request', AuthMiddleware.requirePermission('presensi:mandiri'), ctrl.requestHybrid);
  router.get('/my', ctrl.myHistory);

  router.get('/monitoring', AuthMiddleware.requirePermission('hrd:monitoring'), ctrl.monitoring);
  router.patch('/:id/verify', AuthMiddleware.requirePermission('hrd:monitoring'), ctrl.verify);

  return router;
}
