import { type NextFunction, type Request, type Response } from 'express';
import {
  type CurrentMemberContextDto,
  type InviteIdParam,
  type InviteMemberInput,
  type MemberIdParam,
  type MemberListQueryInput,
  type UpdateMemberRoleInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  getMemberDetail,
  inviteMember,
  listMembers,
  listWorkspaceInvites,
  removeMember,
  revokeInvite,
  updateMemberRole,
} from '../services/member.service.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export async function getCurrentMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const member = await getMemberDetail(tenant.workspaceId, tenant.memberId);
    const payload: CurrentMemberContextDto = {
      member,
      permissions: [...tenant.permissions],
    };
    sendSuccess(res, payload);
  } catch (error) {
    next(error);
  }
}

export async function listMembersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = req.query as unknown as MemberListQueryInput;
    const result = await listMembers(tenant.workspaceId, query);
    sendPaginated(res, result.items, result.meta);
  } catch (error) {
    next(error);
  }
}

export async function getMemberDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MemberIdParam;
    const member = await getMemberDetail(tenant.workspaceId, id);
    sendSuccess(res, member);
  } catch (error) {
    next(error);
  }
}

export async function listWorkspaceInvitesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const invites = await listWorkspaceInvites(tenant.workspaceId);
    sendSuccess(res, invites);
  } catch (error) {
    next(error);
  }
}

export async function inviteMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await inviteMember(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      req.body as InviteMemberInput,
    );
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function revokeInviteController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as InviteIdParam;
    await revokeInvite(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRoleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MemberIdParam;
    const { roleId } = req.body as UpdateMemberRoleInput;
    const updated = await updateMemberRole(tenant.workspaceId, id, tenant.permissions, roleId);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function removeMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MemberIdParam;
    await removeMember(tenant.workspaceId, id, tenant.memberId, tenant.permissions);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
