import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  createHolidaySchema,
  hrIdParamSchema,
  listHolidaysQuerySchema,
  updateHolidaySchema,
} from '../shared/index.js';
import {
  createHolidayController,
  deleteHolidayController,
  listHolidaysController,
  updateHolidayController,
} from '../controllers/hr-admin.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface HolidayRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createHolidayRouter(deps: HolidayRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ query: listHolidaysQuerySchema }),
    asyncHandler(listHolidaysController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: createHolidaySchema }),
    asyncHandler(createHolidayController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema, body: updateHolidaySchema }),
    asyncHandler(updateHolidayController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema }),
    asyncHandler(deleteHolidayController),
  );

  return router;
}
