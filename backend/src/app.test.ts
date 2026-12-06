import { type NextFunction, type Request, type Response } from 'express';
import { ERROR_CODES, PERMISSIONS } from './shared/index.js';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { setRequestAuth, setRequestTenant } from './lib/request-context.js';

describe('API app integration', () => {
  it('GET /api/v1/health should return 200 with service statuses', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        services: {
          database: 'unconfigured',
          redis: 'unconfigured',
        },
      },
    });
  });

  it('GET /api/v1/workspaces without auth header should return 401', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/workspaces');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Missing or invalid authorization header',
      },
    });
  });

  it('GET /api/v1/workspaces/current without valid x-workspace-id should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
    });

    const res = await request(app).get('/api/v1/workspaces/current');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.FORBIDDEN,
        message: 'Valid x-workspace-id header is required',
      },
    });
  });

  it('PATCH /api/v1/workspaces/current without WORKSPACE_UPDATE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const res = await request(app)
      .patch('/api/v1/workspaces/current')
      .send({ name: 'Renamed Workspace' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: ERROR_CODES.FORBIDDEN,
      },
    });
  });

  it('POST /api/v1/workspaces with invalid payload should return 422 validation error', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
    });

    const res = await request(app)
      .post('/api/v1/workspaces')
      .send({ name: 'A', slug: 'INVALID SLUG' });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
      },
    });
  });

  it('unknown route should return 404 JSON envelope', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: ERROR_CODES.NOT_FOUND,
      },
    });
  });

  it('GET /api/v1/teams/tree without TEAMS_READ permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const res = await request(app).get('/api/v1/teams/tree');

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/teams with invalid payload should return 422 validation error', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.TEAMS_MANAGE],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/teams').send({ name: 'A' });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/roles without ROLES_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.ROLES_READ],
        });
        next();
      },
    });

    const res = await request(app)
      .post('/api/v1/roles')
      .send({ name: 'QA', permissions: [PERMISSIONS.WORKSPACE_READ] });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/members/invite with invalid email should return 422 validation error', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.MEMBERS_INVITE],
        });
        next();
      },
    });

    const res = await request(app)
      .post('/api/v1/members/invite')
      .send({ email: 'not-an-email', roleId: '550e8400-e29b-41d4-a716-446655440010' });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/channels without CHAT_WRITE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.CHAT_READ],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/channels').send({ name: 'engineering' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/messages/:id/pin without CHAT_MODERATE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.CHAT_READ, PERMISSIONS.CHAT_WRITE],
        });
        next();
      },
    });

    const res = await request(app).post(
      '/api/v1/messages/550e8400-e29b-41d4-a716-446655440030/pin',
    );

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/uploads/presign with invalid MIME type should return 422 validation error', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.CHAT_READ, PERMISSIONS.CHAT_WRITE],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/uploads/presign').send({
      channelId: '550e8400-e29b-41d4-a716-446655440010',
      fileName: 'notes.txt',
      mimeType: 'invalid-mime',
      size: 120,
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('GET /api/v1/uploads/files/... without auth or valid signature should return 401', async () => {
    const app = createApp();
    const res = await request(app).get(
      '/api/v1/uploads/files/550e8400-e29b-41d4-a716-446655440000/550e8400-e29b-41d4-a716-446655440010/demo.txt',
    );

    expect(res.status).toBe(401);
  });

  it('POST /api/v1/leaves/types without HR_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/leaves/types').send({
      name: 'Study Leave',
      code: 'STUDY',
      defaultAllocation: 5,
    });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/leaves/:id/approve without HR_APPROVE_LEAVE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app)
      .post('/api/v1/leaves/550e8400-e29b-41d4-a716-446655440030/approve')
      .send({ comment: 'Looks good' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/leaves with endDate earlier than startDate should return 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/leaves').send({
      leaveTypeId: '550e8400-e29b-41d4-a716-446655440020',
      startDate: '2026-12-10',
      endDate: '2026-12-05',
      reason: 'Invalid range',
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/holidays without HR_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: 'member-1',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/holidays').send({
      name: 'New Year',
      date: '2027-01-01',
    });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('GET /api/v1/payroll without HR_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app).get('/api/v1/payroll');

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('GET /api/v1/payroll/:otherMemberId without HR_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app).get('/api/v1/payroll/550e8400-e29b-41d4-a716-446655440099');

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('PUT /api/v1/payroll/:memberId without HR_MANAGE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_READ_SELF],
        });
        next();
      },
    });

    const res = await request(app)
      .put('/api/v1/payroll/550e8400-e29b-41d4-a716-446655440010')
      .send({
        baseSalary: 5000,
        effectiveDate: '2026-12-01',
      });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('POST /api/v1/reviews/cycles with invalid date range should return 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_MANAGE],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/reviews/cycles').send({
      name: 'Invalid Cycle',
      startDate: '2026-12-20',
      endDate: '2026-12-10',
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/onboarding/templates without items should return 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.HR_MANAGE],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/onboarding/templates').send({
      title: 'Empty Template',
      items: [],
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/leads without LEADS_WRITE permission should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.LEADS_READ],
        });
        next();
      },
    });

    const res = await request(app).post('/api/v1/leads').send({ name: 'Acme Prospect' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN },
    });
  });

  it('DELETE /api/v1/leads/:id and POST /api/v1/leads/stages without LEADS_MANAGE should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_WRITE],
        });
        next();
      },
    });

    const deleteRes = await request(app).delete(
      '/api/v1/leads/550e8400-e29b-41d4-a716-446655440030',
    );
    expect(deleteRes.status).toBe(403);

    const stageRes = await request(app).post('/api/v1/leads/stages').send({ name: 'Demo' });
    expect(stageRes.status).toBe(403);
  });

  it('PATCH /api/v1/leads/:id/stage with non-UUID stageId should return 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.LEADS_WRITE],
        });
        next();
      },
    });

    const res = await request(app)
      .patch('/api/v1/leads/550e8400-e29b-41d4-a716-446655440030/stage')
      .send({ stageId: 'invalid-stage-id' });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/pages without KB_WRITE and PATCH announcement without KB_PUBLISH should return 403', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.KB_READ],
        });
        next();
      },
    });

    const createRes = await request(app).post('/api/v1/pages').send({ title: 'Runbook' });
    expect(createRes.status).toBe(403);

    const pinRes = await request(app)
      .patch('/api/v1/pages/550e8400-e29b-41d4-a716-446655440030/announcement')
      .send({ isPinnedAnnouncement: true });
    expect(pinRes.status).toBe(403);
  });

  it('PATCH /api/v1/pages/:id/publish with invalid status should return 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.KB_WRITE, PERMISSIONS.KB_PUBLISH],
        });
        next();
      },
    });

    const res = await request(app)
      .patch('/api/v1/pages/550e8400-e29b-41d4-a716-446655440030/publish')
      .send({ status: 'archived' });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('GET /api/v1/dashboard/stats without dashboard permission and PUT widgets without DASHBOARD_ALL return 403', async () => {
    const appNoDash = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const statsRes = await request(appNoDash).get('/api/v1/dashboard/stats');
    expect(statsRes.status).toBe(403);

    const appMember = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.DASHBOARD_SELF],
        });
        next();
      },
    });

    const widgetRes = await request(appMember)
      .put('/api/v1/dashboard/widgets')
      .send({ widgets: [{ id: 'team_overview', enabled: false, position: 0 }] });
    expect(widgetRes.status).toBe(403);
  });

  it('GET /api/v1/dashboard/stats with inverted date range returns 422 validation error', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.DASHBOARD_ALL],
        });
        next();
      },
    });

    const res = await request(app).get(
      '/api/v1/dashboard/stats?startDate=2026-12-10&endDate=2026-12-01',
    );
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('POST /api/v1/notifications without WORKSPACE_UPDATE returns 403 and invalid push payload returns 422', async () => {
    const app = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'test@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const createRes = await request(app)
      .post('/api/v1/notifications')
      .send({ title: 'Notice', body: 'Test alert' });
    expect(createRes.status).toBe(403);

    const pushRes = await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .send({ endpoint: 'not-a-valid-url', keys: { p256dh: '', auth: '' } });
    expect(pushRes.status).toBe(422);
    expect(pushRes.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });
  });

  it('GET /api/v1/integrations/google-calendar/callback without code returns 400 validation/bad request error', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/integrations/google-calendar/callback');
    expect(res.status).toBe(400);
  });

  it('GET /api/v1/docs/openapi.json and /api/v1/docs serve OpenAPI 3.1 API documentation', async () => {
    const app = createApp();

    const jsonRes = await request(app).get('/api/v1/docs/openapi.json');
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body).toMatchObject({
      openapi: '3.1.0',
      info: { title: 'TeamForge API v1' },
    });

    const htmlRes = await request(app).get('/api/v1/docs');
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.text).toContain('TeamForge API v1 Documentation');
  });

  it('POST /api/v1/billing/checkout enforces WORKSPACE_BILLING permission and schema validation', async () => {
    const appMember = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'member@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-1',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const forbiddenRes = await request(appMember)
      .post('/api/v1/billing/checkout')
      .send({ planSlug: 'pro' });
    expect(forbiddenRes.status).toBe(403);

    const appAdmin = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'admin@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-admin',
          permissions: [PERMISSIONS.WORKSPACE_BILLING, PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const validationRes = await request(appAdmin)
      .post('/api/v1/billing/checkout')
      .send({ planSlug: 'invalid-plan' });
    expect(validationRes.status).toBe(422);
    expect(validationRes.body).toMatchObject({
      success: false,
      error: { code: ERROR_CODES.VALIDATION_ERROR },
    });

    const webhookRes = await request(appAdmin).post('/api/v1/billing/webhook').send({});
    expect(webhookRes.status).toBe(400);
  });

  it('POST /api/v1/feedback validates payload and enforces auth/permissions', async () => {
    const appAdmin = createApp({
      authMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestAuth(req, { userId: 'user-1', clerkId: 'clerk-1', email: 'admin@example.com' });
        next();
      },
      tenantMiddleware: (req: Request, _res: Response, next: NextFunction) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-admin',
          permissions: [PERMISSIONS.WORKSPACE_READ],
        });
        next();
      },
    });

    const invalidFeedback = await request(appAdmin)
      .post('/api/v1/feedback')
      .send({ category: 'feature', message: 'hi' });
    expect(invalidFeedback.status).toBe(422);

    const listForbidden = await request(appAdmin).get('/api/v1/feedback');
    expect(listForbidden.status).toBe(403);
  });
});
