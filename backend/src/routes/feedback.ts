import { Router, type RequestHandler } from 'express';
import { createFeedbackSchema, PERMISSIONS } from '../shared/index.js';
import {
  createFeedbackController,
  listFeedbackController,
} from '../controllers/feedback.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { writeRateLimiter } from '../middleware/rate-limit.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface FeedbackRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createFeedbackRouter(deps: FeedbackRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/',
    requirePermission(PERMISSIONS.WORKSPACE_UPDATE),
    asyncHandler(listFeedbackController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.WORKSPACE_READ),
    writeRateLimiter,
    validateRequest({ body: createFeedbackSchema }),
    asyncHandler(createFeedbackController),
  );

  return router;
}
