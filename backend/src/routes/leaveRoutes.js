import { Router } from 'express';
import { LeaveController } from '../controllers/LeaveController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createLeaveRouter() {
  const router = Router();
  const ctrl = new LeaveController();

  router.use(AuthMiddleware.authenticate());

  router.get('/my', ctrl.myRequests);
  router.post('/', ctrl.submit);
  router.get('/:id/attachment', ctrl.attachmentUrl);

  router.get('/', AuthMiddleware.requirePermission('hrd:approval'), ctrl.listAll);
  router.patch('/:id/approve', AuthMiddleware.requirePermission('hrd:approval'), ctrl.approve);

  return router;
}
