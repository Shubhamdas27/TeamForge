import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { type Request, type Response } from 'express';
import { PERMISSIONS } from '../shared/index.js';
import { describe, expect, it, vi } from 'vitest';
import { type TenantPrismaClient } from '../lib/prisma.js';
import { getRequestTenant, setRequestAuth, setRequestTenant } from '../lib/request-context.js';
import { ForbiddenError } from '../utils/errors.js';
import { requirePermission } from './permissions.js';
import { createTenantMiddleware, type TenantDbClient } from './tenant.js';

function createDummyResponse(req: IncomingMessage): Response {
  return new ServerResponse(req) as unknown as Response;
}

function createFakeRequest(workspaceId?: string): Request {
  const req = new IncomingMessage(new Socket()) as unknown as Request;
  req.header = ((name: string) =>
    name.toLowerCase() === 'x-workspace-id' ? workspaceId : undefined) as Request['header'];
  return req;
}

describe('tenant middleware', () => {
  it('should reject with 403 Forbidden when x-workspace-id header is missing', async () => {
    const db: TenantDbClient = {
      member: { findFirst: vi.fn() },
    };
    const middleware = createTenantMiddleware({ db });

    const req = createFakeRequest();
    setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk_1', email: 'a@b.com' });
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);
    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });
  });

  it('should reject with 403 Forbidden when user is not a member of workspace', async () => {
    const db: TenantDbClient = {
      member: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const middleware = createTenantMiddleware({ db });

    const req = createFakeRequest('550e8400-e29b-41d4-a716-446655440000');
    setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk_1', email: 'a@b.com' });
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);
    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });
  });

  it('should populate req.tenant and req.db for active member', async () => {
    const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
    const db: TenantDbClient = {
      member: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'member-1',
          roleId: 'role-1',
          role: {
            deletedAt: null,
            permissions: [PERMISSIONS.WORKSPACE_READ, PERMISSIONS.CHAT_WRITE],
          },
        }),
      },
    };

    const middleware = createTenantMiddleware({
      db,
      tenantPrismaFactory: () => ({}) as unknown as TenantPrismaClient,
    });

    const req = createFakeRequest(workspaceId);
    setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk_1', email: 'a@b.com' });
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);
    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledWith();
    });

    expect(getRequestTenant(req)).toEqual({
      workspaceId,
      memberId: 'member-1',
      roleId: 'role-1',
      permissions: [PERMISSIONS.WORKSPACE_READ, PERMISSIONS.CHAT_WRITE],
    });
  });
});

describe('requirePermission middleware', () => {
  it('should allow when all required permissions are granted', () => {
    const middleware = requirePermission(PERMISSIONS.WORKSPACE_READ);
    const req = createFakeRequest();
    setRequestTenant(req, {
      workspaceId: 'ws-1',
      memberId: 'm-1',
      roleId: 'r-1',
      permissions: [PERMISSIONS.WORKSPACE_READ],
    });
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should reject with ForbiddenError when permission is missing', () => {
    const middleware = requirePermission(PERMISSIONS.WORKSPACE_DELETE);
    const req = createFakeRequest();
    setRequestTenant(req, {
      workspaceId: 'ws-1',
      memberId: 'm-1',
      roleId: 'r-1',
      permissions: [PERMISSIONS.WORKSPACE_READ],
    });
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });
});
