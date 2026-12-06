import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { createTenantPrisma, prisma, type TenantPrismaClient } from '../lib/prisma.js';
import { getRequestAuth, setRequestDb, setRequestTenant } from '../lib/request-context.js';
import { parseRolePermissions } from '../services/mappers.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

const uuidSchema = z.string().uuid();

export interface TenantMemberRecord {
  id: string;
  roleId: string;
  role: {
    deletedAt: Date | null;
    permissions: unknown;
  };
}

export interface TenantDbClient {
  member: {
    findFirst(args: {
      where: {
        workspaceId: string;
        userId: string;
        deletedAt: null;
        workspace: { deletedAt: null };
      };
      include: { role: true };
    }): Promise<TenantMemberRecord | null>;
  };
}

export interface TenantMiddlewareDeps {
  db?: TenantDbClient;
  tenantPrismaFactory?: (workspaceId: string) => TenantPrismaClient;
}

export function createTenantMiddleware(deps: TenantMiddlewareDeps = {}): RequestHandler {
  const db: TenantDbClient = deps.db ?? prisma;
  const tenantPrismaFactory =
    deps.tenantPrismaFactory ?? ((workspaceId: string) => createTenantPrisma(workspaceId, prisma));

  return (req: Request, _res: Response, next: NextFunction): void => {
    void (async () => {
      try {
        const auth = getRequestAuth(req);
        if (!auth) {
          next(new UnauthorizedError('Authentication required before tenant resolution'));
          return;
        }

        const workspaceHeader = req.header('x-workspace-id');
        const parsedId = uuidSchema.safeParse(workspaceHeader);
        if (!parsedId.success) {
          next(new ForbiddenError('Valid x-workspace-id header is required'));
          return;
        }

        const workspaceId = parsedId.data;

        const member = await db.member.findFirst({
          where: {
            workspaceId,
            userId: auth.userId,
            deletedAt: null,
            workspace: {
              deletedAt: null,
            },
          },
          include: {
            role: true,
          },
        });

        if (!member || member.role.deletedAt !== null) {
          next(new ForbiddenError('Access to this workspace is denied'));
          return;
        }

        setRequestTenant(req, {
          workspaceId,
          memberId: member.id,
          roleId: member.roleId,
          permissions: parseRolePermissions(member.role.permissions),
        });
        setRequestDb(req, tenantPrismaFactory(workspaceId));

        next();
      } catch (error) {
        next(error);
      }
    })();
  };
}

export const requireTenant: RequestHandler = createTenantMiddleware();
