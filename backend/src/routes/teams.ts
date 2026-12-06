import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  addTeamMemberSchema,
  createTeamSchema,
  teamIdParamSchema,
  teamMemberParamsSchema,
  updateTeamSchema,
} from '../shared/index.js';
import {
  addTeamMemberController,
  createTeamController,
  deleteTeamController,
  getTeamDetailController,
  getTeamTreeController,
  listTeamsController,
  removeTeamMemberController,
  updateTeamController,
} from '../controllers/team.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface TenantScopedRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createTeamRouter(deps: TenantScopedRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get('/', requirePermission(PERMISSIONS.TEAMS_READ), asyncHandler(listTeamsController));
  router.get(
    '/tree',
    requirePermission(PERMISSIONS.TEAMS_READ),
    asyncHandler(getTeamTreeController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.TEAMS_MANAGE),
    validateRequest({ body: createTeamSchema }),
    asyncHandler(createTeamController),
  );
  router.get(
    '/:id',
    requirePermission(PERMISSIONS.TEAMS_READ),
    validateRequest({ params: teamIdParamSchema }),
    asyncHandler(getTeamDetailController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.TEAMS_MANAGE),
    validateRequest({ params: teamIdParamSchema, body: updateTeamSchema }),
    asyncHandler(updateTeamController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.TEAMS_MANAGE),
    validateRequest({ params: teamIdParamSchema }),
    asyncHandler(deleteTeamController),
  );
  router.post(
    '/:id/members',
    requirePermission(PERMISSIONS.TEAMS_MANAGE),
    validateRequest({ params: teamIdParamSchema, body: addTeamMemberSchema }),
    asyncHandler(addTeamMemberController),
  );
  router.delete(
    '/:id/members/:memberId',
    requirePermission(PERMISSIONS.TEAMS_MANAGE),
    validateRequest({ params: teamMemberParamsSchema }),
    asyncHandler(removeTeamMemberController),
  );

  return router;
}
