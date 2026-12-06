import { z } from 'zod';
import { PAGINATION_DEFAULTS } from '../constants/pagination.js';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
});

export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;
