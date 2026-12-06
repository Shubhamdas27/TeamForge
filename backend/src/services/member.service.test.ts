import { INVITE_STATUSES, PERMISSIONS, SYSTEM_ROLES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    role: {
      findFirst: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    workspaceInvite: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    teamMember: {
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import {
  acceptPendingWorkspaceInvites,
  hasAllPermissions,
  inviteMember,
  removeMember,
} from './member.service.js';

describe('member service & permissions guards', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const roleId = '550e8400-e29b-41d4-a716-446655440010';
  const actorMemberId = '550e8400-e29b-41d4-a716-446655440020';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hasAllPermissions should enforce privilege superset', () => {
    expect(
      hasAllPermissions(
        [PERMISSIONS.WORKSPACE_READ, PERMISSIONS.MEMBERS_INVITE],
        [PERMISSIONS.WORKSPACE_READ],
      ),
    ).toBe(true);

    expect(
      hasAllPermissions(
        [PERMISSIONS.WORKSPACE_READ, PERMISSIONS.MEMBERS_INVITE],
        [PERMISSIONS.WORKSPACE_DELETE],
      ),
    ).toBe(false);
  });

  it('inviteMember should block privilege escalation above actor permissions', async () => {
    prismaMock.role.findFirst.mockResolvedValue({
      id: roleId,
      workspaceId,
      name: SYSTEM_ROLES.SUPER_ADMIN,
      permissions: [PERMISSIONS.WORKSPACE_DELETE, PERMISSIONS.ROLES_MANAGE],
    });

    await expect(
      inviteMember(
        workspaceId,
        actorMemberId,
        [PERMISSIONS.MEMBERS_INVITE, PERMISSIONS.WORKSPACE_READ],
        {
          email: 'new@example.com',
          roleId,
        },
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it('inviteMember should create pending invite when user does not exist yet', async () => {
    const now = new Date('2026-11-28T10:00:00.000Z');
    const expires = new Date('2026-12-05T10:00:00.000Z');

    prismaMock.role.findFirst.mockResolvedValue({
      id: roleId,
      workspaceId,
      name: SYSTEM_ROLES.MEMBER,
      permissions: [PERMISSIONS.WORKSPACE_READ],
    });
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.workspaceInvite.findFirst.mockResolvedValue(null);
    prismaMock.workspaceInvite.create.mockResolvedValue({
      id: 'invite-1',
      workspaceId,
      email: 'newuser@example.com',
      roleId,
      invitedById: actorMemberId,
      status: INVITE_STATUSES.PENDING,
      expiresAt: expires,
      createdAt: now,
      updatedAt: now,
      role: { name: SYSTEM_ROLES.MEMBER },
    });

    const result = await inviteMember(
      workspaceId,
      actorMemberId,
      [PERMISSIONS.WORKSPACE_READ, PERMISSIONS.MEMBERS_INVITE],
      {
        email: 'NewUser@Example.com',
        roleId,
      },
    );

    expect(result.kind).toBe('invite');
    expect(result.invite?.email).toBe('newuser@example.com');
    expect(result.invite?.status).toBe(INVITE_STATUSES.PENDING);
  });

  it('acceptPendingWorkspaceInvites should create membership and mark invite accepted', async () => {
    prismaMock.workspaceInvite.findMany.mockResolvedValue([
      {
        id: 'invite-1',
        workspaceId,
        roleId,
        email: 'joiner@example.com',
        status: INVITE_STATUSES.PENDING,
      },
    ]);

    const txMock = {
      member: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'member-new' }),
        update: vi.fn(),
      },
      workspaceInvite: {
        update: vi.fn().mockResolvedValue({ id: 'invite-1' }),
      },
    };
    prismaMock.$transaction.mockImplementation(async (cb: (tx: typeof txMock) => Promise<number>) =>
      cb(txMock),
    );

    const accepted = await acceptPendingWorkspaceInvites('user-1', 'Joiner@Example.com');

    expect(accepted).toBe(1);
    expect(txMock.member.create).toHaveBeenCalledWith({
      data: {
        workspaceId,
        userId: 'user-1',
        roleId,
      },
    });
    expect(txMock.workspaceInvite.update).toHaveBeenCalledWith({
      where: { id: 'invite-1' },
      data: { status: INVITE_STATUSES.ACCEPTED },
    });
  });

  it('removeMember should prevent removing self or last super_admin', async () => {
    await expect(
      removeMember(workspaceId, actorMemberId, actorMemberId, [PERMISSIONS.WORKSPACE_DELETE]),
    ).rejects.toThrow(BadRequestError);

    prismaMock.member.findFirst.mockResolvedValue({
      id: 'target-super',
      role: { name: SYSTEM_ROLES.SUPER_ADMIN },
    });
    prismaMock.member.count.mockResolvedValue(0);

    await expect(
      removeMember(workspaceId, 'target-super', actorMemberId, [PERMISSIONS.WORKSPACE_DELETE]),
    ).rejects.toThrow(BadRequestError);
  });
});
