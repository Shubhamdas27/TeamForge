import { type NextFunction, type Request, type Response } from 'express';
import { dashboardStatsQuerySchema, updateDashboardWidgetsSchema } from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  getDashboardStats,
  getDashboardWidgets,
  updateDashboardWidgets,
} from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getDashboardStatsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = dashboardStatsQuerySchema.parse(req.query);
    const stats = await getDashboardStats(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, stats);
  } catch (error) {
    next(error);
  }
}

export async function getDashboardWidgetsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const config = await getDashboardWidgets(tenant.workspaceId);
    sendSuccess(res, config);
  } catch (error) {
    next(error);
  }
}

export async function updateDashboardWidgetsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = updateDashboardWidgetsSchema.parse(req.body);
    const config = await updateDashboardWidgets(tenant.workspaceId, body);
    sendSuccess(res, config);
  } catch (error) {
    next(error);
  }
}
