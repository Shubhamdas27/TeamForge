import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  messageIdParamSchema,
  searchMessagesQuerySchema,
  toggleReactionSchema,
  updateMessageSchema,
} from '../shared/index.js';
import {
  deleteMessageController,
  searchMessagesController,
  togglePinMessageController,
  toggleReactionController,
  updateMessageController,
} from '../controllers/message.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface MessageRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createMessageRouter(deps: MessageRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/search',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ query: searchMessagesQuerySchema }),
    asyncHandler(searchMessagesController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: messageIdParamSchema, body: updateMessageSchema }),
    asyncHandler(updateMessageController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: messageIdParamSchema }),
    asyncHandler(deleteMessageController),
  );
  router.post(
    '/:id/pin',
    requirePermission(PERMISSIONS.CHAT_MODERATE),
    validateRequest({ params: messageIdParamSchema }),
    asyncHandler(togglePinMessageController),
  );
  router.post(
    '/:id/reactions',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: messageIdParamSchema, body: toggleReactionSchema }),
    asyncHandler(toggleReactionController),
  );

  return router;
}
