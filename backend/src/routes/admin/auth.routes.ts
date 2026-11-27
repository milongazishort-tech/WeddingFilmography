import { Router } from 'express';
import { AuthController } from '../../controllers/auth.controller.js';
import { validate } from '../../middlewares/validate.js';
import { requireAdmin } from '../../middlewares/auth.js';
import { authRateLimiter } from '../../middlewares/rateLimiter.js';
import { loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../../schemas/auth.schema.js';

const router = Router();

router.post('/login', authRateLimiter, validate(loginSchema), AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', requireAdmin, AuthController.logout);
router.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), AuthController.resetPassword);
router.get('/me', requireAdmin, AuthController.getProfile);

export default router;
