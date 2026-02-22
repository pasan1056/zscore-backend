import { Router } from 'express';
import multer from 'multer';
import { adminController } from './controller';
import { requireAuth, requireAdmin } from '../../middleware/auth';
import { validateBody, validateParams } from '../../middleware/validate';
import { createQuestionSchema, updateQuestionSchema, questionIdSchema } from './schema';

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PNG and JPEG allowed.'));
    }
  },
});

// All admin routes require auth + admin role
router.use(requireAuth, requireAdmin);

router.get('/questions', adminController.getAllQuestions);
router.post(
  '/questions',
  upload.single('image'),
  validateBody(createQuestionSchema),
  adminController.createQuestion
);
router.put(
  '/questions/:id',
  upload.single('image'),
  validateParams(questionIdSchema),
  validateBody(updateQuestionSchema),
  adminController.updateQuestion
);
router.delete(
  '/questions/:id',
  validateParams(questionIdSchema),
  adminController.deleteQuestion
);
router.get(
  '/analytics/question/:id',
  validateParams(questionIdSchema),
  adminController.getAnalytics
);

export default router;