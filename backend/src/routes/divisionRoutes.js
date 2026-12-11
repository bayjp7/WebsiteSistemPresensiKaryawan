import { Router } from 'express';
import { DivisionController } from '../controllers/DivisionController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createDivisionRouter() {
  const router = Router();
  const ctrl = new DivisionController();

  router.use(AuthMiddleware.authenticate());

  router.get('/', ctrl.list);
  router.post('/', AuthMiddleware.requirePermission('hrd:divisi:crud'), ctrl.create);
  router.put('/:id', AuthMiddleware.requirePermission('hrd:divisi:crud'), ctrl.update);

  return router;
}
