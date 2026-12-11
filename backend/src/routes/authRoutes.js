import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createAuthRouter() {
  const router = Router();
  const ctrl = new AuthController();

  router.post('/login', ctrl.login);
  router.post('/forgot-password', ctrl.forgotPassword);
  router.post('/reset-password', ctrl.resetPassword);
  router.get('/demo-accounts', ctrl.demoAccounts);

  router.post('/logout', AuthMiddleware.authenticate(), ctrl.logout);
  router.get('/me', AuthMiddleware.authenticate(), ctrl.me);
  router.post('/change-password', AuthMiddleware.authenticate(), ctrl.changePassword);

  return router;
}
