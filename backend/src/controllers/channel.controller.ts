import { type NextFunction, type Request, type Response } from 'express';
import {
  PERMISSIONS,
  type AddChannelMemberInput,
  type ChannelIdParam,
  type ChannelMemberParams,
  type CreateChannelInput,
  type CreateDmInput,
  type ListChannelsQuery,
  type MarkChannelReadInput,
  type UpdateChannelInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  addChannelMember,
  createChannel,
  createOrGetDirectMessage,
  getChannelDetail,
  joinPublicChannel,
  listMemberChannels,
  markChannelRead,
  removeChannelMember,
  softDeleteChannel,
  updateChannel,
} from '../services/channel.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listChannelsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const channels = await listMemberChannels(
      tenant.workspaceId,
      tenant.memberId,
      req.query as unknown as ListChannelsQuery,
    );
    sendSuccess(res, channels);
  } catch (error) {
    next(error);
  }
}

export async function getChannelDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const channel = await getChannelDetail(tenant.workspaceId, id, tenant.memberId);
    sendSuccess(res, channel);
  } catch (error) {
    next(error);
  }
}

export async function createChannelController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const channel = await createChannel(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateChannelInput,
    );
    sendSuccess(res, channel, 201);
  } catch (error) {
    next(error);
  }
}

export async function createDmController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const channel = await createOrGetDirectMessage(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateDmInput,
    );
    sendSuccess(res, channel, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateChannelController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const hasModerate = tenant.permissions.includes(PERMISSIONS.CHAT_MODERATE);
    const channel = await updateChannel(
      tenant.workspaceId,
      id,
      tenant.memberId,
      hasModerate,
      req.body as UpdateChannelInput,
    );
    sendSuccess(res, channel);
  } catch (error) {
    next(error);
  }
}

export async function deleteChannelController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const hasModerate = tenant.permissions.includes(PERMISSIONS.CHAT_MODERATE);
    await softDeleteChannel(tenant.workspaceId, id, tenant.memberId, hasModerate);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function joinChannelController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const channel = await joinPublicChannel(tenant.workspaceId, id, tenant.memberId);
    sendSuccess(res, channel);
  } catch (error) {
    next(error);
  }
}

export async function addChannelMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const { memberId } = req.body as AddChannelMemberInput;
    const hasModerate = tenant.permissions.includes(PERMISSIONS.CHAT_MODERATE);
    const channel = await addChannelMember(
      tenant.workspaceId,
      id,
      tenant.memberId,
      hasModerate,
      memberId,
    );
    sendSuccess(res, channel, 201);
  } catch (error) {
    next(error);
  }
}

export async function removeChannelMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id, memberId } = req.params as ChannelMemberParams;
    const hasModerate = tenant.permissions.includes(PERMISSIONS.CHAT_MODERATE);
    await removeChannelMember(tenant.workspaceId, id, tenant.memberId, hasModerate, memberId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function markChannelReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const body = req.body as MarkChannelReadInput;
    const result = await markChannelRead(tenant.workspaceId, id, tenant.memberId, body.lastReadAt);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
