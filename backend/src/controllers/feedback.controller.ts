import { type NextFunction, type Request, type Response } from 'express';
import { type CreateFeedbackInput } from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import { createFeedbackEntry, listWorkspaceFeedback } from '../services/feedback.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createFeedbackEntry(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateFeedbackInput,
    );
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function listFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const items = await listWorkspaceFeedback(tenant.workspaceId);
    sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}
