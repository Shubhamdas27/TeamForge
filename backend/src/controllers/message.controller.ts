import { type NextFunction, type Request, type Response } from 'express';
import {
  PERMISSIONS,
  type ChannelIdParam,
  type CreateMessageInput,
  type ListMessagesQuery,
  type MessageIdParam,
  type SearchMessagesQuery,
  type ToggleReactionInput,
  type UpdateMessageInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  createMessage,
  listChannelMessages,
  listPinnedMessages,
  searchWorkspaceMessages,
  softDeleteMessage,
  togglePinMessage,
  toggleReaction,
  updateMessage,
} from '../services/message.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listChannelMessagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const result = await listChannelMessages(
      tenant.workspaceId,
      id,
      tenant.memberId,
      req.query as unknown as ListMessagesQuery,
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function listPinnedMessagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const messages = await listPinnedMessages(tenant.workspaceId, id, tenant.memberId);
    sendSuccess(res, messages);
  } catch (error) {
    next(error);
  }
}

export async function searchMessagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const messages = await searchWorkspaceMessages(
      tenant.workspaceId,
      tenant.memberId,
      req.query as unknown as SearchMessagesQuery,
    );
    sendSuccess(res, messages);
  } catch (error) {
    next(error);
  }
}

export async function createMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as ChannelIdParam;
    const message = await createMessage(
      tenant.workspaceId,
      id,
      tenant.memberId,
      req.body as CreateMessageInput,
    );
    sendSuccess(res, message, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MessageIdParam;
    const message = await updateMessage(
      tenant.workspaceId,
      id,
      tenant.memberId,
      req.body as UpdateMessageInput,
    );
    sendSuccess(res, message);
  } catch (error) {
    next(error);
  }
}

export async function deleteMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MessageIdParam;
    const hasModerate = tenant.permissions.includes(PERMISSIONS.CHAT_MODERATE);
    await softDeleteMessage(tenant.workspaceId, id, tenant.memberId, hasModerate);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function togglePinMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MessageIdParam;
    const message = await togglePinMessage(tenant.workspaceId, id, tenant.memberId);
    sendSuccess(res, message);
  } catch (error) {
    next(error);
  }
}

export async function toggleReactionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as MessageIdParam;
    const result = await toggleReaction(
      tenant.workspaceId,
      id,
      tenant.memberId,
      req.body as ToggleReactionInput,
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
