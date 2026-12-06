import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  createCheckoutSessionSchema,
  createPortalSessionSchema,
} from '../shared/index.js';
import {
  createCheckoutSessionController,
  createCustomerPortalController,
  getSubscriptionController,
  stripeWebhookController,
} from '../controllers/billing.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { apiRateLimiter, writeRateLimiter } from '../middleware/rate-limit.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface BillingRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createBillingRouter(deps: BillingRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  // Stripe webhook verifies signature directly from captured raw request body
  router.post('/webhook', apiRateLimiter, asyncHandler(stripeWebhookController));

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/subscription',
    requirePermission(PERMISSIONS.WORKSPACE_READ),
    asyncHandler(getSubscriptionController),
  );
  router.post(
    '/checkout',
    requirePermission(PERMISSIONS.WORKSPACE_BILLING),
    writeRateLimiter,
    validateRequest({ body: createCheckoutSessionSchema }),
    asyncHandler(createCheckoutSessionController),
  );
  router.post(
    '/portal',
    requirePermission(PERMISSIONS.WORKSPACE_BILLING),
    writeRateLimiter,
    validateRequest({ body: createPortalSessionSchema }),
    asyncHandler(createCustomerPortalController),
  );

  return router;
}
