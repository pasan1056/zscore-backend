import { z } from 'zod';

export const questionFilterSchema = z.object({
  grade: z.enum(['12', '13']).optional(),
  subject_id: z.string().uuid().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
});

export const questionIdSchema = z.object({
  id: z.string().uuid(),
});

export type QuestionFilter = z.infer<typeof questionFilterSchema>;