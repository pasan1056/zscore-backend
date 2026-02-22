import { Request, Response, NextFunction } from 'express';
import { leaderboardService } from '../../services/leaderboard';

export const leaderboardController = {
  getGlobal: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const result = await leaderboardService.getGlobal(page, limit);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getByGrade: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const grade = req.params.grade as '12' | '13';
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const result = await leaderboardService.getByGrade(grade, page, limit);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getMyRank: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await leaderboardService.getUserRank(req.user!.userId);
      res.json({
        success: true,
        data: { rank: result },
      });
    } catch (error) {
      next(error);
    }
  },

  refresh: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await leaderboardService.refresh();
      res.json({
        success: true,
        message: 'Leaderboard refreshed successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};