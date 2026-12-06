import {
  INVITE_STATUSES,
  PERMISSIONS,
  SYSTEM_ROLES,
  type InviteMemberInput,
  type InviteMemberResultDto,
  type MemberDetailDto,
  type MemberListQueryInput,
  type PaginationMeta,
  type Permission,
  type WorkspaceInviteDto,
} from '../shared/index.js';
import { type Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { parseRolePermissions, toMemberDetailDto, toWorkspaceInviteDto } from './mappers.js';

const INVITE_TTL_DAYS = 7;

export function hasAllPermissions(
  actorPermissions: readonly Permission[],
  targetPermissions: readonly Permission[],
): boolean {
  const actorSet = new Set<Permission>(actorPermissions);
  return targetPermissions.every((permission) => actorSet.has(permission));
}

function getInviteExpiryDate(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_TTL_DAYS);
  return expiresAt;
}

const memberDetailInclude = {
  user: true,
  role: true,
  teamMemberships: {
    include: {
      team: {
        select: {
          id: true,
          name: true,
          parentTeamId: true,
          deletedAt: true,
        },
      },
    },
  },
} satisfies Prisma.MemberInclude;

export async function acceptPendingWorkspaceInvites(
  userId: string,
  rawEmail: string,
): Promise<number> {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return 0;
  }

  const pendingInvites = await prisma.workspaceInvite.findMany({
    where: {
      email,
      status: INVITE_STATUSES.PENDING,
      expiresAt: { gt: new Date() },
      workspace: { deletedAt: null },
      role: { deletedAt: null },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (pendingInvites.length === 0) {
    return 0;
  }

  return prisma.$transaction(async (tx) => {
    const handledWorkspaces = new Set<string>();
    let acceptedCount = 0;

    for (const invite of pendingInvites) {
      if (!handledWorkspaces.has(invite.workspaceId)) {
        handledWorkspaces.add(invite.workspaceId);

        const existingMember = await tx.member.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId: invite.workspaceId,
              userId,
            },
          },
        });

        if (!existingMember) {
          await tx.member.create({
            data: {
              workspaceId: invite.workspaceId,
              userId,
              roleId: invite.roleId,
            },
          });
          acceptedCount += 1;
        } else if (existingMember.deletedAt !== null) {
          await tx.member.update({
            where: { id: existingMember.id },
            data: {
              deletedAt: null,
              roleId: invite.roleId,
              joinedAt: new Date(),
            },
          });
          acceptedCount += 1;
        }
      }

      await tx.workspaceInvite.update({
        where: { id: invite.id },
        data: { status: INVITE_STATUSES.ACCEPTED },
      });
    }

    return acceptedCount;
  });
}

export async function listMembers(
  workspaceId: string,
  query: MemberListQueryInput,
): Promise<{ items: MemberDetailDto[]; meta: PaginationMeta }> {
  const search = query.search?.trim();
  const where: Prisma.MemberWhereInput = {
    workspaceId,
    deletedAt: null,
    ...(search
      ? {
          user: {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          },
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [total, members] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      include: memberDetailInclude,
      orderBy: { joinedAt: 'asc' },
      skip,
      take: query.limit,
    }),
  ]);

  return {
    items: members.map((member) => toMemberDetailDto(member)),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getMemberDetail(
  workspaceId: string,
  memberId: string,
): Promise<MemberDetailDto> {
  const member = await prisma.member.findFirst({
    where: { id: memberId, workspaceId, deletedAt: null },
    include: memberDetailInclude,
  });

  if (!member) {
    throw new NotFoundError('Member not found');
  }

  return toMemberDetailDto(member);
}

export async function listWorkspaceInvites(workspaceId: string): Promise<WorkspaceInviteDto[]> {
  const invites = await prisma.workspaceInvite.findMany({
    where: {
      workspaceId,
      status: INVITE_STATUSES.PENDING,
      expiresAt: { gt: new Date() },
      role: { deletedAt: null },
    },
    include: {
      role: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return invites.map((invite) => toWorkspaceInviteDto(invite));
}

export async function inviteMember(
  workspaceId: string,
  invitedByMemberId: string,
  actorPermissions: readonly Permission[],
  input: InviteMemberInput,
): Promise<InviteMemberResultDto> {
  const role = await prisma.role.findFirst({
    where: { id: input.roleId, workspaceId, deletedAt: null },
  });

  if (!role) {
    throw new BadRequestError('Selected role does not exist in this workspace');
  }

  const targetPermissions = parseRolePermissions(role.permissions);
  if (!hasAllPermissions(actorPermissions, targetPermissions)) {
    throw new ForbiddenError('Cannot invite a member with permissions higher than your own');
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const member = await prisma.$transaction(async (tx) => {
      const existingMember = await tx.member.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: existingUser.id,
          },
        },
      });

      if (existingMember && existingMember.deletedAt === null) {
        throw new ConflictError('User is already a member of this workspace');
      }

      const saved = existingMember
        ? await tx.member.update({
            where: { id: existingMember.id },
            data: {
              deletedAt: null,
              roleId: role.id,
              joinedAt: new Date(),
            },
            include: memberDetailInclude,
          })
        : await tx.member.create({
            data: {
              workspaceId,
              userId: existingUser.id,
              roleId: role.id,
            },
            include: memberDetailInclude,
          });

      await tx.workspaceInvite.updateMany({
        where: {
          workspaceId,
          email: normalizedEmail,
          status: INVITE_STATUSES.PENDING,
        },
        data: { status: INVITE_STATUSES.ACCEPTED },
      });

      return saved;
    });

    return {
      kind: 'member',
      member: toMemberDetailDto(member),
    };
  }

  const existingPending = await prisma.workspaceInvite.findFirst({
    where: {
      workspaceId,
      email: normalizedEmail,
      status: INVITE_STATUSES.PENDING,
    },
    orderBy: { createdAt: 'desc' },
  });

  const savedInvite = existingPending
    ? await prisma.workspaceInvite.update({
        where: { id: existingPending.id },
        data: {
          roleId: role.id,
          invitedById: invitedByMemberId,
          expiresAt: getInviteExpiryDate(),
        },
        include: {
          role: {
            select: { name: true },
          },
        },
      })
    : await prisma.workspaceInvite.create({
        data: {
          workspaceId,
          email: normalizedEmail,
          roleId: role.id,
          invitedById: invitedByMemberId,
          status: INVITE_STATUSES.PENDING,
          expiresAt: getInviteExpiryDate(),
        },
        include: {
          role: {
            select: { name: true },
          },
        },
      });

  return {
    kind: 'invite',
    invite: toWorkspaceInviteDto(savedInvite),
  };
}

export async function revokeInvite(workspaceId: string, inviteId: string): Promise<void> {
  const existing = await prisma.workspaceInvite.findFirst({
    where: {
      id: inviteId,
      workspaceId,
      status: INVITE_STATUSES.PENDING,
    },
  });

  if (!existing) {
    throw new NotFoundError('Pending invite not found');
  }

  await prisma.workspaceInvite.update({
    where: { id: existing.id },
    data: { status: INVITE_STATUSES.REVOKED },
  });
}

async function assertSuperAdminRetained(
  workspaceId: string,
  targetMemberId: string,
): Promise<void> {
  const otherSuperAdmins = await prisma.member.count({
    where: {
      workspaceId,
      deletedAt: null,
      id: { not: targetMemberId },
      role: {
        name: SYSTEM_ROLES.SUPER_ADMIN,
        deletedAt: null,
      },
    },
  });

  if (otherSuperAdmins === 0) {
    throw new BadRequestError('Workspace must retain at least one super_admin member');
  }
}

export async function updateMemberRole(
  workspaceId: string,
  memberId: string,
  actorPermissions: readonly Permission[],
  roleId: string,
): Promise<MemberDetailDto> {
  const [targetMember, targetRole] = await Promise.all([
    prisma.member.findFirst({
      where: { id: memberId, workspaceId, deletedAt: null },
      include: { role: true },
    }),
    prisma.role.findFirst({
      where: { id: roleId, workspaceId, deletedAt: null },
    }),
  ]);

  if (!targetMember) {
    throw new NotFoundError('Member not found');
  }
  if (!targetRole) {
    throw new BadRequestError('Role does not exist in this workspace');
  }

  const targetRolePermissions = parseRolePermissions(targetRole.permissions);
  if (!hasAllPermissions(actorPermissions, targetRolePermissions)) {
    throw new ForbiddenError('Cannot assign a role with permissions higher than your own');
  }

  if (
    targetMember.role.name === SYSTEM_ROLES.SUPER_ADMIN &&
    !actorPermissions.includes(PERMISSIONS.WORKSPACE_DELETE)
  ) {
    throw new ForbiddenError('Only a workspace owner can modify a super_admin member');
  }

  if (
    targetMember.role.name === SYSTEM_ROLES.SUPER_ADMIN &&
    targetRole.id !== targetMember.roleId
  ) {
    await assertSuperAdminRetained(workspaceId, targetMember.id);
  }

  const updated = await prisma.member.update({
    where: { id: targetMember.id },
    data: { roleId: targetRole.id },
    include: memberDetailInclude,
  });

  return toMemberDetailDto(updated);
}

export async function removeMember(
  workspaceId: string,
  memberId: string,
  actorMemberId: string,
  actorPermissions: readonly Permission[],
): Promise<void> {
  if (memberId === actorMemberId) {
    throw new BadRequestError('You cannot remove yourself from the workspace');
  }

  const targetMember = await prisma.member.findFirst({
    where: { id: memberId, workspaceId, deletedAt: null },
    include: { role: true },
  });

  if (!targetMember) {
    throw new NotFoundError('Member not found');
  }

  if (
    targetMember.role.name === SYSTEM_ROLES.SUPER_ADMIN &&
    !actorPermissions.includes(PERMISSIONS.WORKSPACE_DELETE)
  ) {
    throw new ForbiddenError('Only a workspace owner can remove a super_admin member');
  }

  if (targetMember.role.name === SYSTEM_ROLES.SUPER_ADMIN) {
    await assertSuperAdminRetained(workspaceId, targetMember.id);
  }

  await prisma.$transaction(async (tx) => {
    await tx.teamMember.deleteMany({
      where: { workspaceId, memberId: targetMember.id },
    });

    await tx.member.update({
      where: { id: targetMember.id },
      data: { deletedAt: new Date() },
    });
  });
}
