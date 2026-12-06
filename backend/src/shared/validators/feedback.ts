import { z } from 'zod';
import { FEEDBACK_CATEGORIES } from '../constants/feedback.js';

export const createFeedbackSchema = z.object({
  category: z
    .enum([FEEDBACK_CATEGORIES.BUG, FEEDBACK_CATEGORIES.FEATURE, FEEDBACK_CATEGORIES.GENERAL])
    .default(FEEDBACK_CATEGORIES.GENERAL),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  message: z
    .string()
    .trim()
    .min(5, 'Feedback message must be at least 5 characters')
    .max(2000, 'Feedback message must be at most 2000 characters'),
  pagePath: z.string().trim().max(240).optional(),
});

export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
