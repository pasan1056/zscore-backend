import { Request, Response, NextFunction } from 'express';
import { adminService } from './service';

export const adminController = {
  createQuestion: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const imageFile = req.file;
      if (!imageFile) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Question image is required',
          },
        });
        return;
      }

      const result = await adminService.createQuestion(
        req.body,
        imageFile,
        req.user!.userId
      );

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  updateQuestion: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const imageFile = req.file;
      const result = await adminService.updateQuestion(
        req.params.id,
        req.body,
        imageFile
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  deleteQuestion: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await adminService.deleteQuestion(req.params.id);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getAnalytics: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await adminService.getQuestionAnalytics(req.params.id);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  getAllQuestions: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const includeInactive = req.query.include_inactive === 'true';
      
      const result = await adminService.getAllQuestions(page, limit, includeInactive);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};