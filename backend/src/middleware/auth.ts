import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { clerkTokenVerifier, type TokenVerifier } from '../lib/clerk.js';
import { prisma } from '../lib/prisma.js';
import { setRequestAuth } from '../lib/request-context.js';
import { UnauthorizedError } from '../utils/errors.js';

export interface AuthUserRecord {
  id: string;
  clerkId: string;
  email: string;
}

export interface AuthDbClient {
  user: {
    findUnique(args: { where: { clerkId: string } }): Promise<AuthUserRecord | null>;
    create(args: { data: { clerkId: string; email: string } }): Promise<AuthUserRecord>;
  };
}

export interface AuthMiddlewareDeps {
  verifier?: TokenVerifier;
  db?: AuthDbClient;
}

function extractBearerToken(header: string | undefined): string | null {
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return null;
  }
  return token;
}

export function createAuthMiddleware(deps: AuthMiddlewareDeps = {}): RequestHandler {
  const verifier = deps.verifier ?? clerkTokenVerifier;
  const db: AuthDbClient = deps.db ?? prisma;

  return (req: Request, _res: Response, next: NextFunction): void => {
    void (async () => {
      try {
        const token = extractBearerToken(req.header('authorization'));
        if (!token) {
          next(new UnauthorizedError('Missing or invalid authorization header'));
          return;
        }

        let claims;
        try {
          claims = await verifier.verify(token);
        } catch {
          next(new UnauthorizedError('Invalid or expired authentication token'));
          return;
        }

        let user = await db.user.findUnique({
          where: { clerkId: claims.clerkId },
        });

        if (!user) {
          if (!claims.email) {
            next(new UnauthorizedError('User profile is not synchronized'));
            return;
          }
          user = await db.user.create({
            data: {
              clerkId: claims.clerkId,
              email: claims.email.trim().toLowerCase(),
            },
          });
        }

        setRequestAuth(req, {
          userId: user.id,
          clerkId: user.clerkId,
          email: user.email,
        });

        next();
      } catch (error) {
        next(error);
      }
    })();
  };
}

export const requireAuth: RequestHandler = createAuthMiddleware();
