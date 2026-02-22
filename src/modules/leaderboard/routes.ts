import { Router } from 'express';
import { leaderboardController } from './controller';
import { requireAuth, requireAdmin } from '../../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/global', leaderboardController.getGlobal);
router.get('/grade/:grade', leaderboardController.getByGrade);
router.get('/me', leaderboardController.getMyRank);
router.post('/refresh', requireAdmin, leaderboardController.refresh);

export default router;