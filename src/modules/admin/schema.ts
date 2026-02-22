import { z } from 'zod';

export const createQuestionSchema = z.object({
  subject_id: z.string().uuid(),
  grade: z.enum(['12', '13']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  option_a: z.string().min(1).max(500),
  option_b: z.string().min(1).max(500),
  option_c: z.string().min(1).max(500),
  option_d: z.string().min(1).max(500),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
});

export const updateQuestionSchema = z.object({
  subject_id: z.string().uuid().optional(),
  grade: z.enum(['12', '13']).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  option_a: z.string().min(1).max(500).optional(),
  option_b: z.string().min(1).max(500).optional(),
  option_c: z.string().min(1).max(500).optional(),
  option_d: z.string().min(1).max(500).optional(),
  correct_option: z.enum(['A', 'B', 'C', 'D']).optional(),
  is_active: z.boolean().optional(),
});

export const questionIdSchema = z.object({
  id: z.string().uuid(),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;