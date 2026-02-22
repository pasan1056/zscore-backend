import { Router } from 'express';
import { authController } from './controller';
import { validateBody } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { signupSchema, loginSchema } from './schema';

const router = Router();

router.post('/signup', validateBody(signupSchema), authController.signup);
router.post('/login', validateBody(loginSchema), authController.login);
router.get('/me', requireAuth, authController.getMe);

export default router;