import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  adjustLeaveBalanceSchema,
  createLeaveRequestSchema,
  createLeaveTypeSchema,
  hrIdParamSchema,
  listLeaveBalancesQuerySchema,
  listLeaveRequestsQuerySchema,
  reviewLeaveRequestSchema,
  updateLeaveTypeSchema,
} from '../shared/index.js';
import {
  adjustLeaveBalanceController,
  approveLeaveRequestController,
  cancelLeaveRequestController,
  createLeaveRequestController,
  createLeaveTypeController,
  deleteLeaveTypeController,
  listLeaveBalancesController,
  listLeaveRequestsController,
  listLeaveTypesController,
  rejectLeaveRequestController,
  updateLeaveTypeController,
} from '../controllers/leave.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface LeaveRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createLeaveRouter(deps: LeaveRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/types',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    asyncHandler(listLeaveTypesController),
  );
  router.post(
    '/types',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: createLeaveTypeSchema }),
    asyncHandler(createLeaveTypeController),
  );
  router.patch(
    '/types/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema, body: updateLeaveTypeSchema }),
    asyncHandler(updateLeaveTypeController),
  );
  router.delete(
    '/types/:id',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ params: hrIdParamSchema }),
    asyncHandler(deleteLeaveTypeController),
  );

  router.get(
    '/balance',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ query: listLeaveBalancesQuerySchema }),
    asyncHandler(listLeaveBalancesController),
  );
  router.put(
    '/balance',
    requirePermission(PERMISSIONS.HR_MANAGE),
    validateRequest({ body: adjustLeaveBalanceSchema }),
    asyncHandler(adjustLeaveBalanceController),
  );

  router.get(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ query: listLeaveRequestsQuerySchema }),
    asyncHandler(listLeaveRequestsController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ body: createLeaveRequestSchema }),
    asyncHandler(createLeaveRequestController),
  );
  router.post(
    '/:id/approve',
    requirePermission(PERMISSIONS.HR_APPROVE_LEAVE),
    validateRequest({ params: hrIdParamSchema, body: reviewLeaveRequestSchema }),
    asyncHandler(approveLeaveRequestController),
  );
  router.post(
    '/:id/reject',
    requirePermission(PERMISSIONS.HR_APPROVE_LEAVE),
    validateRequest({ params: hrIdParamSchema, body: reviewLeaveRequestSchema }),
    asyncHandler(rejectLeaveRequestController),
  );
  router.post(
    '/:id/cancel',
    requirePermission(PERMISSIONS.HR_READ_SELF),
    validateRequest({ params: hrIdParamSchema }),
    asyncHandler(cancelLeaveRequestController),
  );

  return router;
}
