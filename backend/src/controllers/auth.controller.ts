import { type NextFunction, type Request, type Response } from 'express';
import { getRawBody } from '../lib/request-context.js';
import { processClerkWebhook } from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

export async function clerkWebhookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await processClerkWebhook(getRawBody(req), {
      svixId: req.header('svix-id'),
      svixTimestamp: req.header('svix-timestamp'),
      svixSignature: req.header('svix-signature'),
    });
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
