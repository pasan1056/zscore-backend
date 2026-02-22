import { Request, Response, NextFunction } from 'express';
import { attemptService } from './service';

export const attemptController = {
  submitAttempt: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await attemptService.submitAttempt(req.user!.userId, req.body);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getHistory: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const result = await attemptService.getAttemptHistory(req.user!.userId, page, limit);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getStats: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await attemptService.getUserStats(req.user!.userId);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};