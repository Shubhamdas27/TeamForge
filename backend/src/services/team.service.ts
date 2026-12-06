import {
  type CreateTeamInput,
  type TeamDetailDto,
  type TeamMemberDto,
  type TeamSummaryDto,
  type TeamTreeNodeDto,
  type UpdateTeamInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import { toTeamDto, toTeamMemberDto, toTeamSummaryDto } from './mappers.js';
import { ensureTeamChannel } from './channel.service.js';

function sortTeamNodes(nodes: TeamTreeNodeDto[]): void {
  nodes.sort((a, b) => a.name.localeCompare(b.name));
  for (const node of nodes) {
    if (node.children.length > 0) {
      sortTeamNodes(node.children);
    }
  }
}

export function buildTeamTree(teams: readonly TeamSummaryDto[]): TeamTreeNodeDto[] {
  const nodeMap = new Map<string, TeamTreeNodeDto>();
  for (const team of teams) {
    nodeMap.set(team.id, { ...team, children: [] });
  }

  const roots: TeamTreeNodeDto[] = [];
  for (const team of teams) {
    const node = nodeMap.get(team.id);
    if (!node) {
      continue;
    }

    if (team.parentTeamId) {
      const parent = nodeMap.get(team.parentTeamId);
      if (parent && parent.id !== node.id) {
        parent.children.push(node);
        continue;
      }
    }

    roots.push(node);
  }

  sortTeamNodes(roots);
  return roots;
}

export function wouldCreateTeamCycle(
  teams: readonly { id: string; parentTeamId: string | null }[],
  teamId: string,
  candidateParentId: string,
): boolean {
  if (candidateParentId === teamId) {
    return true;
  }

  const parentById = new Map<string, string | null>();
  for (const team of teams) {
    parentById.set(team.id, team.parentTeamId);
  }

  const visited = new Set<string>();
  let current: string | null | undefined = candidateParentId;

  while (current) {
    if (current === teamId) {
      return true;
    }
    if (visited.has(current)) {
      return true;
    }
    visited.add(current);
    current = parentById.get(current) ?? null;
  }

  return false;
}

export async function listTeams(workspaceId: string): Promise<TeamSummaryDto[]> {
  const teams = await prisma.team.findMany({
    where: { workspaceId, deletedAt: null },
    include: {
      _count: {
        select: {
          members: {
            where: {
              member: { deletedAt: null },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return teams.map((team) => toTeamSummaryDto(team, team._count.members));
}

export async function getTeamTree(workspaceId: string): Promise<TeamTreeNodeDto[]> {
  const teams = await listTeams(workspaceId);
  return buildTeamTree(teams);
}

export async function getTeamDetail(workspaceId: string, teamId: string): Promise<TeamDetailDto> {
  const team = await prisma.team.findFirst({
    where: { id: teamId, workspaceId, deletedAt: null },
    include: {
      parentTeam: {
        select: { id: true, name: true, deletedAt: true },
      },
      subTeams: {
        where: { deletedAt: null },
        include: {
          _count: {
            select: {
              members: {
                where: {
                  member: { deletedAt: null },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      },
      members: {
        where: {
          member: { deletedAt: null },
        },
        include: {
          member: {
            include: {
              user: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!team) {
    throw new NotFoundError('Team not found');
  }

  return {
    ...toTeamDto(team),
    parentTeam:
      team.parentTeam && team.parentTeam.deletedAt === null
        ? { id: team.parentTeam.id, name: team.parentTeam.name }
        : null,
    subTeams: team.subTeams.map((sub) => toTeamSummaryDto(sub, sub._count.members)),
    members: team.members.map((record) => toTeamMemberDto(record)),
  };
}

export async function createTeam(
  workspaceId: string,
  input: CreateTeamInput,
): Promise<TeamSummaryDto> {
  const parentTeamId = input.parentTeamId ?? null;

  if (parentTeamId) {
    const parentTeam = await prisma.team.findFirst({
      where: { id: parentTeamId, workspaceId, deletedAt: null },
    });
    if (!parentTeam) {
      throw new BadRequestError('Parent team does not exist in this workspace');
    }
  }

  const team = await prisma.team.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      parentTeamId,
    },
  });

  await ensureTeamChannel(workspaceId, team.id, team.name);

  return toTeamSummaryDto(team, 0);
}

export async function updateTeam(
  workspaceId: string,
  teamId: string,
  input: UpdateTeamInput,
): Promise<TeamSummaryDto> {
  const existing = await prisma.team.findFirst({
    where: { id: teamId, workspaceId, deletedAt: null },
  });

  if (!existing) {
    throw new NotFoundError('Team not found');
  }

  if (input.parentTeamId !== undefined && input.parentTeamId !== null) {
    const allTeams = await prisma.team.findMany({
      where: { workspaceId, deletedAt: null },
      select: { id: true, parentTeamId: true },
    });

    const parentExists = allTeams.some((t) => t.id === input.parentTeamId);
    if (!parentExists) {
      throw new BadRequestError('Parent team does not exist in this workspace');
    }

    if (wouldCreateTeamCycle(allTeams, teamId, input.parentTeamId)) {
      throw new BadRequestError('Cannot assign a team as a child of itself or its sub-team');
    }
  }

  const updated = await prisma.team.update({
    where: { id: teamId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.parentTeamId !== undefined ? { parentTeamId: input.parentTeamId } : {}),
    },
    include: {
      _count: {
        select: {
          members: {
            where: {
              member: { deletedAt: null },
            },
          },
        },
      },
    },
  });

  return toTeamSummaryDto(updated, updated._count.members);
}

export async function softDeleteTeam(workspaceId: string, teamId: string): Promise<void> {
  const existing = await prisma.team.findFirst({
    where: { id: teamId, workspaceId, deletedAt: null },
    include: {
      _count: {
        select: {
          subTeams: {
            where: { deletedAt: null },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError('Team not found');
  }

  if (existing._count.subTeams > 0) {
    throw new ConflictError('Move or delete sub-teams before deleting this team');
  }

  await prisma.$transaction(async (tx) => {
    await tx.teamMember.deleteMany({
      where: { workspaceId, teamId },
    });

    await tx.team.update({
      where: { id: teamId },
      data: { deletedAt: new Date() },
    });
  });
}

export async function addTeamMember(
  workspaceId: string,
  teamId: string,
  memberId: string,
): Promise<TeamMemberDto> {
  const [team, member] = await Promise.all([
    prisma.team.findFirst({ where: { id: teamId, workspaceId, deletedAt: null } }),
    prisma.member.findFirst({ where: { id: memberId, workspaceId, deletedAt: null } }),
  ]);

  if (!team) {
    throw new NotFoundError('Team not found');
  }
  if (!member) {
    throw new NotFoundError('Member not found in this workspace');
  }

  const existing = await prisma.teamMember.findUnique({
    where: {
      teamId_memberId: {
        teamId,
        memberId,
      },
    },
  });

  if (existing) {
    throw new ConflictError('Member is already assigned to this team');
  }

  const created = await prisma.teamMember.create({
    data: {
      workspaceId,
      teamId,
      memberId,
    },
    include: {
      member: {
        include: {
          user: true,
          role: true,
        },
      },
    },
  });

  return toTeamMemberDto(created);
}

export async function removeTeamMember(
  workspaceId: string,
  teamId: string,
  memberId: string,
): Promise<void> {
  const existing = await prisma.teamMember.findFirst({
    where: {
      workspaceId,
      teamId,
      memberId,
    },
  });

  if (!existing) {
    throw new NotFoundError('Member is not assigned to this team');
  }

  await prisma.teamMember.delete({
    where: { id: existing.id },
  });
}
