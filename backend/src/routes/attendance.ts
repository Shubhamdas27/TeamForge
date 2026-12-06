import { Router, type RequestHandler } from 'express';
import { PERMISSIONS, attendanceActionSchema, listAttendanceQuerySchema } from '../shared/index.js';
import {
  clockInController,
  clockOutController,
  listAttendanceController,
} from '../controllers/hr-admin.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface AttendanceRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createAttendanceRouter(deps: AttendanceRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ query: listAttendanceQuerySchema }),
    asyncHandler(listAttendanceController),
  );
  router.post(
    '/clock-in',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ body: attendanceActionSchema }),
    asyncHandler(clockInController),
  );
  router.post(
    '/clock-out',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ body: attendanceActionSchema }),
    asyncHandler(clockOutController),
  );

  return router;
}
