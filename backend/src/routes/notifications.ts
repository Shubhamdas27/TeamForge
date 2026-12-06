import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  createNotificationSchema,
  listNotificationsQuerySchema,
  notificationIdParamSchema,
  registerPushSubscriptionSchema,
  unregisterPushSubscriptionSchema,
  updateNotificationPreferencesSchema,
} from '../shared/index.js';
import {
  createNotificationController,
  getNotificationPreferencesController,
  getWebPushConfigController,
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
  subscribePushController,
  unsubscribePushController,
  updateNotificationPreferencesController,
} from '../controllers/notifications.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface NotificationsRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createNotificationsRouter(deps: NotificationsRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/',
    validateRequest({ query: listNotificationsQuerySchema }),
    asyncHandler(listNotificationsController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.WORKSPACE_UPDATE),
    validateRequest({ body: createNotificationSchema }),
    asyncHandler(createNotificationController),
  );
  router.patch('/read-all', asyncHandler(markAllNotificationsReadController));
  router.patch(
    '/:id/read',
    validateRequest({ params: notificationIdParamSchema }),
    asyncHandler(markNotificationReadController),
  );

  router.get('/preferences', asyncHandler(getNotificationPreferencesController));
  router.put(
    '/preferences',
    validateRequest({ body: updateNotificationPreferencesSchema }),
    asyncHandler(updateNotificationPreferencesController),
  );

  router.get('/push/config', asyncHandler(getWebPushConfigController));
  router.post(
    '/push/subscribe',
    validateRequest({ body: registerPushSubscriptionSchema }),
    asyncHandler(subscribePushController),
  );
  router.post(
    '/push/unsubscribe',
    validateRequest({ body: unregisterPushSubscriptionSchema }),
    asyncHandler(unsubscribePushController),
  );

  return router;
}
