import { Router, type RequestHandler } from 'express';
import {
  PERMISSIONS,
  createRoleSchema,
  roleIdParamSchema,
  updateRoleSchema,
} from '../shared/index.js';
import {
  createRoleController,
  deleteRoleController,
  getRolePermissionsController,
  listRolesController,
  updateRoleController,
} from '../controllers/role.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface RoleRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createRoleRouter(deps: RoleRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  router.get('/', requirePermission(PERMISSIONS.ROLES_READ), asyncHandler(listRolesController));
  router.post(
    '/',
    requirePermission(PERMISSIONS.ROLES_MANAGE),
    validateRequest({ body: createRoleSchema }),
    asyncHandler(createRoleController),
  );
  router.get(
    '/:id/permissions',
    requirePermission(PERMISSIONS.ROLES_READ),
    validateRequest({ params: roleIdParamSchema }),
    asyncHandler(getRolePermissionsController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.ROLES_MANAGE),
    validateRequest({ params: roleIdParamSchema, body: updateRoleSchema }),
    asyncHandler(updateRoleController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.ROLES_MANAGE),
    validateRequest({ params: roleIdParamSchema }),
    asyncHandler(deleteRoleController),
  );

  return router;
}
