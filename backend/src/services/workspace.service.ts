import {
  DEFAULT_LEAVE_TYPES,
  DEFAULT_ROLE_PERMISSIONS,
  SYSTEM_ROLES,
  WORKSPACE_PLANS,
  type CreateWorkspaceInput,
  type UpdateWorkspaceInput,
  type WorkspaceDto,
  type WorkspacePlan,
} from '../shared/index.js';
import { type Workspace } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import { acceptPendingWorkspaceInvites } from './member.service.js';

function toWorkspaceDto(workspace: Workspace): WorkspaceDto {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    logoUrl: workspace.logoUrl,
    timezone: workspace.timezone,
    plan: workspace.plan as WorkspacePlan,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

async function attachDeveloperToDemoCompany(userId: string): Promise<void> {
  const demoWorkspace = await prisma.workspace.findFirst({
    where: {
      slug: 'acme-cloud',
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!demoWorkspace) {
    return;
  }

  const superAdminRole = await prisma.role.findFirst({
    where: {
      workspaceId: demoWorkspace.id,
      name: 'super_admin',
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!superAdminRole) {
    return;
  }

  const member = await prisma.member.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: demoWorkspace.id,
        userId,
      },
    },
    update: {
      deletedAt: null,
      roleId: superAdminRole.id,
    },
    create: {
      workspaceId: demoWorkspace.id,
      userId,
      roleId: superAdminRole.id,
    },
    select: { id: true },
  });

  const [publicChannels, rootTeam, leaveTypes] = await Promise.all([
    prisma.channel.findMany({
      where: { workspaceId: demoWorkspace.id, type: 'public', deletedAt: null },
      select: { id: true },
    }),
    prisma.team.findFirst({
      where: { workspaceId: demoWorkspace.id, parentTeamId: null, deletedAt: null },
      select: { id: true },
    }),
    prisma.leaveType.findMany({
      where: { workspaceId: demoWorkspace.id, deletedAt: null },
      select: { id: true, defaultAllocation: true },
    }),
  ]);

  if (publicChannels.length > 0) {
    await prisma.channelMember.createMany({
      data: publicChannels.map((ch) => ({
        workspaceId: demoWorkspace.id,
        channelId: ch.id,
        memberId: member.id,
      })),
      skipDuplicates: true,
    });
  }

  if (rootTeam) {
    await prisma.teamMember.createMany({
      data: [
        {
          workspaceId: demoWorkspace.id,
          teamId: rootTeam.id,
          memberId: member.id,
        },
      ],
      skipDuplicates: true,
    });
  }

  if (leaveTypes.length > 0) {
    const year = new Date().getUTCFullYear();
    await prisma.leaveBalance.createMany({
      data: leaveTypes.map((lt) => ({
        workspaceId: demoWorkspace.id,
        memberId: member.id,
        leaveTypeId: lt.id,
        year,
        allocated: lt.defaultAllocation,
        used: 0,
        pending: 0,
      })),
      skipDuplicates: true,
    });
  }

  await prisma.payroll.upsert({
    where: { memberId: member.id },
    update: {},
    create: {
      workspaceId: demoWorkspace.id,
      memberId: member.id,
      baseSalary: 12000,
      currency: 'USD',
      payFrequency: 'monthly',
      allowances: [{ label: 'Workspace Allowance', amount: 350 }],
      deductions: [{ label: 'Estimated Withholding', amount: 2400 }],
      netPay: 9950,
      bankLast4: '8042',
      effectiveDate: new Date().toISOString().slice(0, 10),
    },
  });

  await prisma.notification.create({
    data: {
      workspaceId: demoWorkspace.id,
      memberId: member.id,
      type: 'system',
      title: 'Welcome to Acme Cloud HQ',
      body: 'Explore live channels, review pending PTO requests in HR Portal, drag CRM deals on Kanban, or publish a Knowledge Base doc.',
      href: '/dashboard',
    },
  });
}

export async function listUserWorkspaces(userId: string): Promise<WorkspaceDto[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  if (user?.email) {
    await acceptPendingWorkspaceInvites(userId, user.email);
  }

  const memberInclude = {
    where: {
      userId,
      deletedAt: null,
      workspace: {
        deletedAt: null,
      },
    },
    include: {
      workspace: true,
    },
    orderBy: {
      createdAt: 'asc' as const,
    },
  };

  let memberships = await prisma.member.findMany(memberInclude);

  if (
    memberships.length === 0 &&
    process.env['NODE_ENV'] === 'development' &&
    process.env['AUTO_JOIN_DEMO_COMPANY'] === 'true'
  ) {
    await attachDeveloperToDemoCompany(userId);
    memberships = await prisma.member.findMany(memberInclude);
  }

  return memberships.map((membership) => toWorkspaceDto(membership.workspace));
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
): Promise<WorkspaceDto> {
  const existing = await prisma.workspace.findUnique({
    where: { slug: input.slug },
  });

  if (existing) {
    throw new ConflictError(`Workspace slug "${input.slug}" is already taken`);
  }

  const created = await prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.create({
      data: {
        name: input.name,
        slug: input.slug,
        timezone: input.timezone,
        plan: WORKSPACE_PLANS.FREE,
      },
    });

    let superAdminRoleId = '';
    for (const roleName of Object.values(SYSTEM_ROLES)) {
      const role = await tx.role.create({
        data: {
          workspaceId: workspace.id,
          name: roleName,
          description: `Default ${roleName} role`,
          isSystem: true,
          permissions: [...DEFAULT_ROLE_PERMISSIONS[roleName]],
        },
      });
      if (roleName === SYSTEM_ROLES.SUPER_ADMIN) {
        superAdminRoleId = role.id;
      }
    }

    const member = await tx.member.create({
      data: {
        workspaceId: workspace.id,
        userId,
        roleId: superAdminRoleId,
      },
    });

    const rootTeam = await tx.team.create({
      data: {
        workspaceId: workspace.id,
        name: 'General',
        description: 'Workspace-wide root team',
      },
    });

    await tx.teamMember.create({
      data: {
        workspaceId: workspace.id,
        teamId: rootTeam.id,
        memberId: member.id,
      },
    });

    await tx.channel.create({
      data: {
        workspaceId: workspace.id,
        teamId: rootTeam.id,
        name: 'general',
        slug: 'general',
        topic: 'Company-wide announcements and general discussion',
        type: 'public',
        createdById: member.id,
        members: {
          create: {
            workspaceId: workspace.id,
            memberId: member.id,
          },
        },
      },
    });

    await tx.leaveType.createMany({
      data: DEFAULT_LEAVE_TYPES.map((lt) => ({
        workspaceId: workspace.id,
        name: lt.name,
        code: lt.code,
        defaultAllocation: lt.defaultAllocation,
        color: lt.color,
        isPaid: lt.isPaid,
        requiresApproval: lt.requiresApproval,
      })),
    });

    return workspace;
  });

  return toWorkspaceDto(created);
}

export async function getWorkspaceById(workspaceId: string): Promise<WorkspaceDto> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  return toWorkspaceDto(workspace);
}

export async function updateWorkspace(
  workspaceId: string,
  input: UpdateWorkspaceInput,
): Promise<WorkspaceDto> {
  const existing = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
  });

  if (!existing) {
    throw new NotFoundError('Workspace not found');
  }

  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
      ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
    },
  });

  return toWorkspaceDto(updated);
}

export async function softDeleteWorkspace(workspaceId: string): Promise<void> {
  const existing = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
  });

  if (!existing) {
    throw new NotFoundError('Workspace not found');
  }

  await prisma.workspace.update({
    where: { id: workspaceId },
    data: { deletedAt: new Date() },
  });
}
