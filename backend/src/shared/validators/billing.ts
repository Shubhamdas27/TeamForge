import { z } from 'zod';
import { WORKSPACE_PLANS } from '../constants/roles.js';

export const createCheckoutSessionSchema = z.object({
  planSlug: z.enum([WORKSPACE_PLANS.FREE, WORKSPACE_PLANS.PRO, WORKSPACE_PLANS.ENTERPRISE]),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionSchema>;

export const createPortalSessionSchema = z.object({
  returnUrl: z.string().url().optional(),
});

export type CreatePortalSessionInput = z.infer<typeof createPortalSessionSchema>;
