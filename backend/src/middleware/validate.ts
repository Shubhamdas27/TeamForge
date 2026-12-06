import { type NextFunction, type Request, type Response } from 'express';
import { type ZodTypeAny } from 'zod';
import { ValidationError } from '../utils/errors.js';

export interface RequestValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const parsedParams = schemas.params.safeParse(req.params);
        if (!parsedParams.success) {
          next(new ValidationError('Invalid route parameters', parsedParams.error.flatten()));
          return;
        }
        req.params = parsedParams.data as Record<string, string>;
      }

      if (schemas.query) {
        const parsedQuery = schemas.query.safeParse(req.query);
        if (!parsedQuery.success) {
          next(new ValidationError('Invalid query parameters', parsedQuery.error.flatten()));
          return;
        }
        req.query = parsedQuery.data as Request['query'];
      }

      if (schemas.body) {
        const parsedBody = schemas.body.safeParse(req.body);
        if (!parsedBody.success) {
          next(new ValidationError('Invalid request payload', parsedBody.error.flatten()));
          return;
        }
        req.body = parsedBody.data as unknown;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
