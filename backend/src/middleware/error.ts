import { type NextFunction, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { ERROR_CODES, type ApiErrorResponse } from '../shared/index.js';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { captureBackendException } from '../lib/monitoring.js';
import { getRequestTenant } from '../lib/request-context.js';
import { AppError, NotFoundError } from '../utils/errors.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details: err.flatten(),
      },
    };
    res.status(422).json(payload);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const payload: ApiErrorResponse = {
        success: false,
        error: {
          code: ERROR_CODES.CONFLICT,
          message: 'A record with the provided unique value already exists',
        },
      };
      res.status(409).json(payload);
      return;
    }

    if (err.code === 'P2025') {
      const payload: ApiErrorResponse = {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Requested record was not found',
        },
      };
      res.status(404).json(payload);
      return;
    }
  }

  logger.error({ err, path: req.originalUrl, method: req.method }, 'Unhandled API error');
  void captureBackendException(err, {
    path: req.originalUrl,
    method: req.method,
    workspaceId: getRequestTenant(req)?.workspaceId,
    source: 'express-error-handler',
  });

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message:
        env.NODE_ENV === 'production'
          ? 'An unexpected internal error occurred'
          : err instanceof Error
            ? err.message
            : 'An unexpected internal error occurred',
    },
  };
  res.status(500).json(payload);
}
