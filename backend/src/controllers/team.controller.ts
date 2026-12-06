import { type NextFunction, type Request, type Response } from 'express';
import {
  type AddTeamMemberInput,
  type CreateTeamInput,
  type TeamIdParam,
  type TeamMemberParams,
  type UpdateTeamInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  addTeamMember,
  createTeam,
  getTeamDetail,
  getTeamTree,
  listTeams,
  removeTeamMember,
  softDeleteTeam,
  updateTeam,
} from '../services/team.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listTeamsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const teams = await listTeams(tenant.workspaceId);
    sendSuccess(res, teams);
  } catch (error) {
    next(error);
  }
}

export async function getTeamTreeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const tree = await getTeamTree(tenant.workspaceId);
    sendSuccess(res, tree);
  } catch (error) {
    next(error);
  }
}

export async function getTeamDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as TeamIdParam;
    const team = await getTeamDetail(tenant.workspaceId, id);
    sendSuccess(res, team);
  } catch (error) {
    next(error);
  }
}

export async function createTeamController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const team = await createTeam(tenant.workspaceId, req.body as CreateTeamInput);
    sendSuccess(res, team, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateTeamController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as TeamIdParam;
    const team = await updateTeam(tenant.workspaceId, id, req.body as UpdateTeamInput);
    sendSuccess(res, team);
  } catch (error) {
    next(error);
  }
}

export async function deleteTeamController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as TeamIdParam;
    await softDeleteTeam(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function addTeamMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as TeamIdParam;
    const { memberId } = req.body as AddTeamMemberInput;
    const added = await addTeamMember(tenant.workspaceId, id, memberId);
    sendSuccess(res, added, 201);
  } catch (error) {
    next(error);
  }
}

export async function removeTeamMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id, memberId } = req.params as TeamMemberParams;
    await removeTeamMember(tenant.workspaceId, id, memberId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
