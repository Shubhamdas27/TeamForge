import { Router, type RequestHandler } from 'express';
import { PERMISSIONS, createWorkspaceSchema, updateWorkspaceSchema } from '../shared/index.js';
import {
  createWorkspaceController,
  deleteCurrentWorkspaceController,
  getCurrentWorkspaceController,
  listWorkspacesController,
  updateCurrentWorkspaceController,
} from '../controllers/workspace.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface WorkspaceRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createWorkspaceRouter(deps: WorkspaceRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware);

  router.get('/', asyncHandler(listWorkspacesController));
  router.post(
    '/',
    validateRequest({ body: createWorkspaceSchema }),
    asyncHandler(createWorkspaceController),
  );

  router.get(
    '/current',
    tenantMiddleware,
    requirePermission(PERMISSIONS.WORKSPACE_READ),
    asyncHandler(getCurrentWorkspaceController),
  );
  router.patch(
    '/current',
    tenantMiddleware,
    requirePermission(PERMISSIONS.WORKSPACE_UPDATE),
    validateRequest({ body: updateWorkspaceSchema }),
    asyncHandler(updateCurrentWorkspaceController),
  );
  router.delete(
    '/current',
    tenantMiddleware,
    requirePermission(PERMISSIONS.WORKSPACE_DELETE),
    asyncHandler(deleteCurrentWorkspaceController),
  );

  return router;
}
