import { z } from 'zod';

export const submitAttemptSchema = z.object({
  question_id: z.string().uuid(),
  selected_option: z.enum(['A', 'B', 'C', 'D']),
});

export const attemptHistorySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
});

export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;