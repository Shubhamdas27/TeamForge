import { Router, type RequestHandler } from 'express';
import { PERMISSIONS, payrollMemberParamSchema, upsertPayrollSchema } from '../shared/index.js';
import {
  getMemberPayrollController,
  getMyPayrollController,
  listPayrollsController,
  upsertPayrollController,
} from '../controllers/payroll.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface PayrollRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createPayrollRouter(deps: PayrollRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/me',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    asyncHandler(getMyPayrollController),
  );
  router.get('/', requirePermission(PERMISSIONS.HR_MANAGE), asyncHandler(listPayrollsController));
  router.get(
    '/:memberId',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ params: payrollMemberParamSchema }),
    asyncHandler(getMemberPayrollController),
  );
  router.put(
    '/:memberId',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: payrollMemberParamSchema, body: upsertPayrollSchema }),
    asyncHandler(upsertPayrollController),
  );

  return router;
}
