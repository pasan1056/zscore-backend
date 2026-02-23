import { Router } from 'express';
import authRoutes from '../modules/auth/routes';
import questionRoutes from '../modules/questions/routes';
import attemptRoutes from '../modules/attempts/routes';
import leaderboardRoutes from '../modules/leaderboard/routes';
import adminRoutes from '../modules/admin/routes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'ZScore API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/questions', questionRoutes);
router.use('/attempts', attemptRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/admin', adminRoutes);

export default router;