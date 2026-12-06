import { type NextFunction, type Request, type Response } from 'express';
import { getHealthStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

export async function healthController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const status = await getHealthStatus();
    sendSuccess(res, status, status.status === 'ok' ? 200 : 503);
  } catch (error) {
    next(error);
  }
}
