import { PERMISSIONS, SYSTEM_ROLES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, ForbiddenError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    role: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import { createRole, deleteRole, updateRole } from './role.service.js';

describe('role service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('createRole should reject duplicate role names in the same workspace', async () => {
    prismaMock.role.findFirst.mockResolvedValue({ id: 'role-existing', name: 'Analyst' });

    await expect(
      createRole(workspaceId, {
        name: 'Analyst',
        permissions: [PERMISSIONS.WORKSPACE_READ],
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('updateRole should protect super_admin from modification', async () => {
    prismaMock.role.findFirst.mockResolvedValue({
      id: 'role-super',
      workspaceId,
      name: SYSTEM_ROLES.SUPER_ADMIN,
      isSystem: true,
    });

    await expect(
      updateRole(workspaceId, 'role-super', {
        permissions: [PERMISSIONS.WORKSPACE_READ],
      }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('updateRole should forbid renaming system roles', async () => {
    prismaMock.role.findFirst.mockResolvedValue({
      id: 'role-admin',
      workspaceId,
      name: SYSTEM_ROLES.ADMIN,
      isSystem: true,
    });

    await expect(
      updateRole(workspaceId, 'role-admin', {
        name: 'Renamed Admin',
      }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('deleteRole should forbid deleting system roles', async () => {
    prismaMock.role.findFirst.mockResolvedValue({
      id: 'role-member',
      isSystem: true,
      _count: { members: 0, invites: 0 },
    });

    await expect(deleteRole(workspaceId, 'role-member')).rejects.toThrow(ForbiddenError);
  });

  it('deleteRole should reject deleting a custom role still assigned to members', async () => {
    prismaMock.role.findFirst.mockResolvedValue({
      id: 'role-custom',
      isSystem: false,
      _count: { members: 3, invites: 0 },
    });

    await expect(deleteRole(workspaceId, 'role-custom')).rejects.toThrow(ConflictError);
  });
});
