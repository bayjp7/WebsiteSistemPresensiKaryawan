import { Router } from 'express';
import { ReportController } from '../controllers/ReportController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createReportRouter() {
  const router = Router();
  const ctrl = new ReportController();

  router.use(AuthMiddleware.authenticate(), AuthMiddleware.requirePermission('hrd:laporan:export'));

  router.get('/recap', ctrl.recap);
  router.get('/export/excel', ctrl.exportExcel);
  router.get('/export/pdf', ctrl.exportPDF);

  return router;
}
