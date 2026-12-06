import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  assignReviewsSchema,
  createReviewCycleSchema,
  hrIdParamSchema,
  listReviewsQuerySchema,
  reviewCycleSummaryQuerySchema,
  submitReviewSchema,
  updateReviewCycleSchema,
} from '../shared/index.js';
import {
  assignReviewsController,
  createReviewCycleController,
  getCycle360SummaryController,
  listReviewCyclesController,
  listReviewsController,
  submitReviewController,
  updateReviewCycleController,
} from '../controllers/reviews.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface ReviewsRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createReviewsRouter(deps: ReviewsRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/cycles',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    asyncHandler(listReviewCyclesController),
  );
  router.post(
    '/cycles',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: createReviewCycleSchema }),
    asyncHandler(createReviewCycleController),
  );
  router.patch(
    '/cycles/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema, body: updateReviewCycleSchema }),
    asyncHandler(updateReviewCycleController),
  );
  router.post(
    '/cycles/:id/assign',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema, body: assignReviewsSchema }),
    asyncHandler(assignReviewsController),
  );
  router.get(
    '/cycles/:id/360',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ params: hrIdParamSchema, query: reviewCycleSummaryQuerySchema }),
    asyncHandler(getCycle360SummaryController),
  );

  router.get(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ query: listReviewsQuerySchema }),
    asyncHandler(listReviewsController),
  );
  router.post(
    '/:id/submit',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ params: hrIdParamSchema, body: submitReviewSchema }),
    asyncHandler(submitReviewController),
  );

  return router;
}
