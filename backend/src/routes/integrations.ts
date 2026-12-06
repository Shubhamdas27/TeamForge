import { Router, type RequestHandler } from 'express';
import { syncGoogleCalendarSchema, updateGoogleCalendarSettingsSchema } from '../shared/index.js';
import {
  disconnectGoogleCalendarController,
  getGoogleCalendarConnectUrlController,
  getGoogleCalendarStatusController,
  googleCalendarCallbackController,
  syncGoogleCalendarController,
  updateGoogleCalendarSettingsController,
} from '../controllers/google-calendar.controller.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface IntegrationsRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createIntegrationsRouter(deps: IntegrationsRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  // Browser redirect callback verified via HMAC-signed state token (no Bearer header from Google)
  router.get('/google-calendar/callback', asyncHandler(googleCalendarCallbackController));

  router.use('/google-calendar', deps.authMiddleware, tenantMiddleware);
  router.get('/google-calendar/status', asyncHandler(getGoogleCalendarStatusController));
  router.get('/google-calendar/connect', getGoogleCalendarConnectUrlController);
  router.patch(
    '/google-calendar/settings',
    validateRequest({ body: updateGoogleCalendarSettingsSchema }),
    asyncHandler(updateGoogleCalendarSettingsController),
  );
  router.post(
    '/google-calendar/sync',
    validateRequest({ body: syncGoogleCalendarSchema }),
    asyncHandler(syncGoogleCalendarController),
  );
  router.delete('/google-calendar', asyncHandler(disconnectGoogleCalendarController));

  return router;
}
