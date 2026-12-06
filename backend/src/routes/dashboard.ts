import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  dashboardStatsQuerySchema,
  updateDashboardWidgetsSchema,
} from '../shared/index.js';
import {
  getDashboardStatsController,
  getDashboardWidgetsController,
  updateDashboardWidgetsController,
} from '../controllers/dashboard.controller.js';
import { requireAnyPermission, requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface DashboardRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createDashboardRouter(deps: DashboardRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/stats',
    requireAnyPermission(
      PERMISSIONS.DASHBOARD_SELF,
      PERMISSIONS.DASHBOARD_TEAM,
      PERMISSIONS.DASHBOARD_ALL,
    ),
    validateRequest({ query: dashboardStatsQuerySchema }),
    asyncHandler(getDashboardStatsController),
  );

  router.get(
    '/widgets',
    requireAnyPermission(
      PERMISSIONS.DASHBOARD_SELF,
      PERMISSIONS.DASHBOARD_TEAM,
      PERMISSIONS.DASHBOARD_ALL,
    ),
    asyncHandler(getDashboardWidgetsController),
  );

  router.put(
    '/widgets',
    requirePermission(PERMISSIONS.DASHBOARD_ALL),
    validateRequest({ body: updateDashboardWidgetsSchema }),
    asyncHandler(updateDashboardWidgetsController),
  );

  return router;
}
