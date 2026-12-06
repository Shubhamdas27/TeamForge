import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { type BillingResource } from '../shared/index.js';
import { getRequestTenant } from '../lib/request-context.js';
import { checkPlanQuota } from '../services/billing.service.js';
import { ForbiddenError } from '../utils/errors.js';

export function requirePlanQuota(resource: BillingResource): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    void (async () => {
      try {
        const tenant = getRequestTenant(req);
        if (!tenant) {
          next(new ForbiddenError('Tenant context is required'));
          return;
        }
        await checkPlanQuota(tenant.workspaceId, resource);
        next();
      } catch (error) {
        next(error);
      }
    })();
  };
}
