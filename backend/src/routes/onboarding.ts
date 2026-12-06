import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  assignOnboardingSchema,
  checklistItemParamSchema,
  createOnboardingTemplateSchema,
  hrIdParamSchema,
  toggleChecklistItemSchema,
  updateOnboardingTemplateSchema,
} from '../shared/index.js';
import {
  assignOnboardingController,
  createOnboardingTemplateController,
  deleteOnboardingTemplateController,
  listOnboardingChecklistsController,
  listOnboardingTemplatesController,
  toggleChecklistItemController,
  updateOnboardingTemplateController,
} from '../controllers/onboarding.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface OnboardingRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createOnboardingRouter(deps: OnboardingRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/templates',
    requirePermission(PERMISSIONS.HR_MANAGE),
    asyncHandler(listOnboardingTemplatesController),
  );
  router.post(
    '/templates',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: createOnboardingTemplateSchema }),
    asyncHandler(createOnboardingTemplateController),
  );
  router.patch(
    '/templates/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema, body: updateOnboardingTemplateSchema }),
    asyncHandler(updateOnboardingTemplateController),
  );
  router.delete(
    '/templates/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema }),
    asyncHandler(deleteOnboardingTemplateController),
  );

  router.post(
    '/assign',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: assignOnboardingSchema }),
    asyncHandler(assignOnboardingController),
  );
  router.get(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    asyncHandler(listOnboardingChecklistsController),
  );
  router.patch(
    '/items/:itemId',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ params: checklistItemParamSchema, body: toggleChecklistItemSchema }),
    asyncHandler(toggleChecklistItemController),
  );

  return router;
}
