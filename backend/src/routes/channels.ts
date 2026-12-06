import { Router, type RequestHandler } from 'express';
import {
  BILLING_RESOURCES,
  PERMISSIONS,
  addChannelMemberSchema,
  channelIdParamSchema,
  channelMemberParamsSchema,
  createChannelSchema,
  createDmSchema,
  createMessageSchema,
  listChannelsQuerySchema,
  listMessagesQuerySchema,
  markChannelReadSchema,
  updateChannelSchema,
} from '../shared/index.js';
import {
  addChannelMemberController,
  createChannelController,
  createDmController,
  deleteChannelController,
  getChannelDetailController,
  joinChannelController,
  listChannelsController,
  markChannelReadController,
  removeChannelMemberController,
  updateChannelController,
} from '../controllers/channel.controller.js';
import {
  createMessageController,
  listChannelMessagesController,
  listPinnedMessagesController,
} from '../controllers/message.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requirePlanQuota } from '../middleware/plan-gate.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface ChannelRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createChannelRouter(deps: ChannelRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get(
    '/',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ query: listChannelsQuerySchema }),
    asyncHandler(listChannelsController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ body: createChannelSchema }),
    requirePlanQuota(BILLING_RESOURCES.CHANNELS),
    asyncHandler(createChannelController),
  );
  router.post(
    '/dm',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ body: createDmSchema }),
    asyncHandler(createDmController),
  );
  router.get(
    '/:id',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ params: channelIdParamSchema }),
    asyncHandler(getChannelDetailController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelIdParamSchema, body: updateChannelSchema }),
    asyncHandler(updateChannelController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelIdParamSchema }),
    asyncHandler(deleteChannelController),
  );
  router.post(
    '/:id/join',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelIdParamSchema }),
    asyncHandler(joinChannelController),
  );
  router.post(
    '/:id/read',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ params: channelIdParamSchema, body: markChannelReadSchema }),
    asyncHandler(markChannelReadController),
  );
  router.post(
    '/:id/members',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelIdParamSchema, body: addChannelMemberSchema }),
    asyncHandler(addChannelMemberController),
  );
  router.delete(
    '/:id/members/:memberId',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelMemberParamsSchema }),
    asyncHandler(removeChannelMemberController),
  );
  router.get(
    '/:id/pins',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ params: channelIdParamSchema }),
    asyncHandler(listPinnedMessagesController),
  );
  router.get(
    '/:id/messages',
    requirePermission(PERMISSIONS.CHAT_READ),
    validateRequest({ params: channelIdParamSchema, query: listMessagesQuerySchema }),
    asyncHandler(listChannelMessagesController),
  );
  router.post(
    '/:id/messages',
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ params: channelIdParamSchema, body: createMessageSchema }),
    asyncHandler(createMessageController),
  );

  return router;
}
