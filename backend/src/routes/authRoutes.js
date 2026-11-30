import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createAuthRouter() {
  const router = Router();
  const ctrl = new AuthController();

  router.post('/login', ctrl.login);
  router.get('/demo-accounts', ctrl.demoAccounts);
  router.get('/me', AuthMiddleware.authenticate(), ctrl.me);

  return router;
}
