import { type IncomingMessage } from 'node:http';
import { type AuthContext, type TenantContext } from '../shared/index.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { type TenantPrismaClient } from './prisma.js';

interface RequestContextStore {
  auth?: AuthContext;
  tenant?: TenantContext;
  db?: TenantPrismaClient;
  rawBody?: Buffer;
}

const requestContextMap = new WeakMap<IncomingMessage, RequestContextStore>();

function getOrCreateStore(req: IncomingMessage): RequestContextStore {
  let store = requestContextMap.get(req);
  if (!store) {
    store = {};
    requestContextMap.set(req, store);
  }
  return store;
}

export function setRequestAuth(req: IncomingMessage, auth: AuthContext): void {
  getOrCreateStore(req).auth = auth;
}

export function getRequestAuth(req: IncomingMessage): AuthContext | undefined {
  return requestContextMap.get(req)?.auth;
}

export function setRequestTenant(req: IncomingMessage, tenant: TenantContext): void {
  getOrCreateStore(req).tenant = tenant;
}

export function getRequestTenant(req: IncomingMessage): TenantContext | undefined {
  return requestContextMap.get(req)?.tenant;
}

export function setRequestDb(req: IncomingMessage, db: TenantPrismaClient): void {
  getOrCreateStore(req).db = db;
}

export function getRequestDb(req: IncomingMessage): TenantPrismaClient | undefined {
  return requestContextMap.get(req)?.db;
}

export function setRawBody(req: IncomingMessage, rawBody: Buffer): void {
  getOrCreateStore(req).rawBody = rawBody;
}

export function getRawBody(req: IncomingMessage): Buffer | undefined {
  return requestContextMap.get(req)?.rawBody;
}

export function requireRequestAuth(req: IncomingMessage): AuthContext {
  const auth = getRequestAuth(req);
  if (!auth) {
    throw new UnauthorizedError();
  }
  return auth;
}

export function requireRequestTenant(req: IncomingMessage): TenantContext {
  const tenant = getRequestTenant(req);
  if (!tenant) {
    throw new ForbiddenError('Tenant context required');
  }
  return tenant;
}
