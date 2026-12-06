import { Router, type RequestHandler } from 'express';
import {
  BILLING_RESOURCES,
  PERMISSIONS,
  inviteIdParamSchema,
  inviteMemberSchema,
  memberIdParamSchema,
  memberListQuerySchema,
  updateMemberRoleSchema,
} from '../shared/index.js';
import {
  getCurrentMemberController,
  getMemberDetailController,
  inviteMemberController,
  listMembersController,
  listWorkspaceInvitesController,
  removeMemberController,
  revokeInviteController,
  updateMemberRoleController,
} from '../controllers/member.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requirePlanQuota } from '../middleware/plan-gate.js';
import { writeRateLimiter } from '../middleware/rate-limit.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface MemberRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createMemberRouter(deps: MemberRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get('/me', asyncHandler(getCurrentMemberController));
  router.get(
    '/invites',
    requirePermission(PERMISSIONS.MEMBERS_READ),
    asyncHandler(listWorkspaceInvitesController),
  );
  router.post(
    '/invite',
    requirePermission(PERMISSIONS.MEMBERS_INVITE),
    writeRateLimiter,
    validateRequest({ body: inviteMemberSchema }),
    requirePlanQuota(BILLING_RESOURCES.MEMBERS),
    asyncHandler(inviteMemberController),
  );
  router.delete(
    '/invites/:id',
    requirePermission(PERMISSIONS.MEMBERS_MANAGE),
    validateRequest({ params: inviteIdParamSchema }),
    asyncHandler(revokeInviteController),
  );
  router.get(
    '/',
    requirePermission(PERMISSIONS.MEMBERS_READ),
    validateRequest({ query: memberListQuerySchema }),
    asyncHandler(listMembersController),
  );
  router.get(
    '/:id',
    requirePermission(PERMISSIONS.MEMBERS_READ),
    validateRequest({ params: memberIdParamSchema }),
    asyncHandler(getMemberDetailController),
  );
  router.patch(
    '/:id/role',
    requirePermission(PERMISSIONS.MEMBERS_MANAGE),
    validateRequest({ params: memberIdParamSchema, body: updateMemberRoleSchema }),
    asyncHandler(updateMemberRoleController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.MEMBERS_MANAGE),
    validateRequest({ params: memberIdParamSchema }),
    asyncHandler(removeMemberController),
  );

  return router;
}
