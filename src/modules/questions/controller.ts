import { Request, Response, NextFunction } from 'express';
import { questionService } from './service';

export const questionController = {
  getQuestions: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await questionService.getQuestions(req.query as any, req.user!.grade);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getSubjects: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const grade = req.query.grade as '12' | '13' | undefined;
      const result = await questionService.getSubjects(grade);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getQuestionById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await questionService.getQuestionById(req.params.id);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};