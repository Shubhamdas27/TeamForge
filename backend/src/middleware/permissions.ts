import { type NextFunction, type Request, type Response } from 'express';
import { type Permission } from '../shared/index.js';
import { getRequestTenant } from '../lib/request-context.js';
import { ForbiddenError } from '../utils/errors.js';

export function requirePermission(...required: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const tenant = getRequestTenant(req);
    if (!tenant) {
      next(new ForbiddenError('Tenant context is required'));
      return;
    }

    const granted = new Set<Permission>(tenant.permissions);
    const hasAll = required.every((permission) => granted.has(permission));

    if (!hasAll) {
      next(new ForbiddenError('Insufficient permissions for this action'));
      return;
    }

    next();
  };
}

export function requireAnyPermission(...candidates: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const tenant = getRequestTenant(req);
    if (!tenant) {
      next(new ForbiddenError('Tenant context is required'));
      return;
    }

    const granted = new Set<Permission>(tenant.permissions);
    const hasAny = candidates.some((permission) => granted.has(permission));

    if (!hasAny) {
      next(new ForbiddenError('Insufficient permissions for this action'));
      return;
    }

    next();
  };
}
