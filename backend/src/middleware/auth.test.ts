import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { type Request, type Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { getRequestAuth } from '../lib/request-context.js';
import { UnauthorizedError } from '../utils/errors.js';
import { createAuthMiddleware, type AuthDbClient } from './auth.js';

function createDummyResponse(req: IncomingMessage): Response {
  return new ServerResponse(req) as unknown as Response;
}

function createFakeRequest(authHeader?: string): Request {
  const req = new IncomingMessage(new Socket()) as unknown as Request;
  req.header = ((name: string) =>
    name.toLowerCase() === 'authorization' ? authHeader : undefined) as Request['header'];
  return req;
}

describe('auth middleware', () => {
  it('should reject requests missing Bearer header', async () => {
    const db: AuthDbClient = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    const middleware = createAuthMiddleware({
      verifier: { verify: vi.fn() },
      db,
    });

    const req = createFakeRequest();
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);
    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });
  });

  it('should attach req.auth when token verifies and user exists', async () => {
    const db: AuthDbClient = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'user-1',
          clerkId: 'clerk_123',
          email: 'alice@example.com',
        }),
        create: vi.fn(),
      },
    };

    const middleware = createAuthMiddleware({
      verifier: {
        verify: vi.fn().mockResolvedValue({ clerkId: 'clerk_123', email: 'alice@example.com' }),
      },
      db,
    });

    const req = createFakeRequest('Bearer valid-jwt');
    const next = vi.fn();

    middleware(req, createDummyResponse(req), next);
    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledWith();
    });

    expect(getRequestAuth(req)).toEqual({
      userId: 'user-1',
      clerkId: 'clerk_123',
      email: 'alice@example.com',
    });
  });
});
