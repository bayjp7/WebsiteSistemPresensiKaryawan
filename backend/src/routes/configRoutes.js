import { Router } from 'express';
import { ConfigController } from '../controllers/ConfigController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createConfigRouter() {
  const router = Router();
  const ctrl = new ConfigController();

  router.use(AuthMiddleware.authenticate());

  router.get('/', ctrl.get);
  router.put('/', AuthMiddleware.requirePermission('hrd:geofence:config'), ctrl.update);

  return router;
}
