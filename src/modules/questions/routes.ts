import { Router } from 'express';
import { questionController } from './controller';
import { requireAuth } from '../../middleware/auth';
import { validateQuery, validateParams } from '../../middleware/validate';
import { questionFilterSchema, questionIdSchema } from './schema';

const router = Router();

router.use(requireAuth); // All question routes require auth

router.get('/', validateQuery(questionFilterSchema), questionController.getQuestions);
router.get('/subjects', questionController.getSubjects);
router.get('/:id', validateParams(questionIdSchema), questionController.getQuestionById);

export default router;