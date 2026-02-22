import { Router } from 'express';
import { attemptController } from './controller';
import { requireAuth } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import { submitAttemptSchema, attemptHistorySchema } from './schema';

const router = Router();

router.use(requireAuth);

router.post('/', validateBody(submitAttemptSchema), attemptController.submitAttempt);
router.get('/history', validateQuery(attemptHistorySchema), attemptController.getHistory);
router.get('/stats', attemptController.getStats);

export default router;