import { type Response } from 'express';
import {
  type ApiSuccessResponse,
  type PaginatedResponse,
  type PaginationMeta,
} from '../shared/index.js';

export function sendSuccess(res: Response, data: unknown, statusCode = 200): void {
  const payload: ApiSuccessResponse<unknown> = {
    success: true,
    data,
  };
  res.status(statusCode).json(payload);
}

export function sendPaginated(
  res: Response,
  data: unknown[],
  meta: PaginationMeta,
  statusCode = 200,
): void {
  const payload: PaginatedResponse<unknown> = {
    success: true,
    data,
    meta,
  };
  res.status(statusCode).json(payload);
}
