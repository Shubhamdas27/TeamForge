import { type NextFunction, type Request, type Response } from 'express';
import { type CreateRoleInput, type RoleIdParam, type UpdateRoleInput } from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  createRole,
  deleteRole,
  getRoleById,
  listRoles,
  updateRole,
} from '../services/role.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listRolesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const roles = await listRoles(tenant.workspaceId);
    sendSuccess(res, roles);
  } catch (error) {
    next(error);
  }
}

export async function getRolePermissionsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as RoleIdParam;
    const role = await getRoleById(tenant.workspaceId, id);
    sendSuccess(res, role);
  } catch (error) {
    next(error);
  }
}

export async function createRoleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const role = await createRole(tenant.workspaceId, req.body as CreateRoleInput);
    sendSuccess(res, role, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateRoleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as RoleIdParam;
    const role = await updateRole(tenant.workspaceId, id, req.body as UpdateRoleInput);
    sendSuccess(res, role);
  } catch (error) {
    next(error);
  }
}

export async function deleteRoleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as RoleIdParam;
    await deleteRole(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
