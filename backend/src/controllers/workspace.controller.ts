import { type NextFunction, type Request, type Response } from 'express';
import { type CreateWorkspaceInput, type UpdateWorkspaceInput } from '../shared/index.js';
import { getRequestAuth, getRequestTenant } from '../lib/request-context.js';
import {
  createWorkspace,
  getWorkspaceById,
  listUserWorkspaces,
  softDeleteWorkspace,
  updateWorkspace,
} from '../services/workspace.service.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export async function listWorkspacesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = getRequestAuth(req);
    if (!auth) {
      throw new UnauthorizedError();
    }
    const workspaces = await listUserWorkspaces(auth.userId);
    sendSuccess(res, workspaces);
  } catch (error) {
    next(error);
  }
}

export async function createWorkspaceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = getRequestAuth(req);
    if (!auth) {
      throw new UnauthorizedError();
    }
    const workspace = await createWorkspace(auth.userId, req.body as CreateWorkspaceInput);
    sendSuccess(res, workspace, 201);
  } catch (error) {
    next(error);
  }
}

export async function getCurrentWorkspaceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = getRequestTenant(req);
    if (!tenant) {
      throw new ForbiddenError('Tenant context required');
    }
    const workspace = await getWorkspaceById(tenant.workspaceId);
    sendSuccess(res, workspace);
  } catch (error) {
    next(error);
  }
}

export async function updateCurrentWorkspaceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = getRequestTenant(req);
    if (!tenant) {
      throw new ForbiddenError('Tenant context required');
    }
    const workspace = await updateWorkspace(tenant.workspaceId, req.body as UpdateWorkspaceInput);
    sendSuccess(res, workspace);
  } catch (error) {
    next(error);
  }
}

export async function deleteCurrentWorkspaceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = getRequestTenant(req);
    if (!tenant) {
      throw new ForbiddenError('Tenant context required');
    }
    await softDeleteWorkspace(tenant.workspaceId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
