import { type NextFunction, type Request, type Response } from 'express';
import {
  createNotificationSchema,
  listNotificationsQuerySchema,
  notificationIdParamSchema,
  registerPushSubscriptionSchema,
  unregisterPushSubscriptionSchema,
  updateNotificationPreferencesSchema,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  createManualNotification,
  getNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from '../services/notifications.service.js';
import {
  getWebPushConfig,
  subscribePushNotifications,
  unsubscribePushNotifications,
} from '../services/web-push.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listNotificationsQuerySchema.parse(req.query);
    const result = await listNotifications(tenant.workspaceId, tenant.memberId, query);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function createNotificationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = createNotificationSchema.parse(req.body);
    const created = await createManualNotification(tenant.workspaceId, tenant.memberId, body);
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = notificationIdParamSchema.parse(req.params);
    const updated = await markNotificationRead(tenant.workspaceId, tenant.memberId, id);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await markAllNotificationsRead(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getNotificationPreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const prefs = await getNotificationPreferences(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, prefs);
  } catch (error) {
    next(error);
  }
}

export async function updateNotificationPreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = updateNotificationPreferencesSchema.parse(req.body);
    const prefs = await updateNotificationPreferences(tenant.workspaceId, tenant.memberId, body);
    sendSuccess(res, prefs);
  } catch (error) {
    next(error);
  }
}

export async function getWebPushConfigController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const config = await getWebPushConfig(tenant.workspaceId, tenant.memberId);
    sendSuccess(res, config);
  } catch (error) {
    next(error);
  }
}

export async function subscribePushController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = registerPushSubscriptionSchema.parse(req.body);
    const config = await subscribePushNotifications(tenant.workspaceId, tenant.memberId, body);
    sendSuccess(res, config, 201);
  } catch (error) {
    next(error);
  }
}

export async function unsubscribePushController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const body = unregisterPushSubscriptionSchema.parse(req.body);
    const config = await unsubscribePushNotifications(
      tenant.workspaceId,
      tenant.memberId,
      body.endpoint,
    );
    sendSuccess(res, config);
  } catch (error) {
    next(error);
  }
}
