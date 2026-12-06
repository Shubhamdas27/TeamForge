import { type NextFunction, type Request, type Response } from 'express';
import { syncGoogleCalendarSchema, updateGoogleCalendarSettingsSchema } from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  buildGoogleCalendarConnectUrl,
  disconnectGoogleCalendar,
  getGoogleCalendarStatus,
  handleGoogleCalendarOAuthCallback,
  syncGoogleCalendar,
  updateGoogleCalendarSettings,
} from '../services/google-calendar.service.js';
import { BadRequestError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export async function getGoogleCalendarStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const status = await getGoogleCalendarStatus(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, status);
  } catch (error) {
    next(error);
  }
}

export function getGoogleCalendarConnectUrlController(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const tenant = requireRequestTenant(req);
    const authUrl = buildGoogleCalendarConnectUrl(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, { authUrl });
  } catch (error) {
    next(error);
  }
}

export async function googleCalendarCallbackController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : '';
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : '';
    if (!code || !state) {
      throw new BadRequestError('Missing Google OAuth code or state parameter');
    }

    const redirectUrl = await handleGoogleCalendarOAuthCallback(code, state);
    res.redirect(302, redirectUrl);
  } catch (error) {
    next(error);
  }
}

export async function updateGoogleCalendarSettingsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = updateGoogleCalendarSettingsSchema.parse(req.body);
    const status = await updateGoogleCalendarSettings(tenant.workspaceId, tenant.memberId, body);
    sendSuccess(res, status);
  } catch (error) {
    next(error);
  }
}

export async function syncGoogleCalendarController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = syncGoogleCalendarSchema.parse(req.body ?? {});
    const result = await syncGoogleCalendar(tenant.workspaceId, tenant.memberId, body);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function disconnectGoogleCalendarController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const status = await disconnectGoogleCalendar(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, status);
  } catch (error) {
    next(error);
  }
}
