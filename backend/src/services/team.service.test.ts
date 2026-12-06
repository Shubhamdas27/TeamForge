import { type TeamSummaryDto } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    team: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    teamMember: {
      deleteMany: vi.fn(),
    },
    channel: {
      findFirst: vi.fn(),
      create: vi.fn(),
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
  buildTeamTree,
  createTeam,
  softDeleteTeam,
  updateTeam,
  wouldCreateTeamCycle,
} from './team.service.js';

function makeTeam(
  overrides: Partial<TeamSummaryDto> & { id: string; name: string },
): TeamSummaryDto {
  return {
    workspaceId: '550e8400-e29b-41d4-a716-446655440000',
    description: null,
    parentTeamId: null,
    memberCount: 0,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
    ...overrides,
  };
}

describe('team hierarchy helpers', () => {
  it('buildTeamTree should nest children under parents and sort alphabetically', () => {
    const flat: TeamSummaryDto[] = [
      makeTeam({ id: 't-eng', name: 'Engineering', memberCount: 4 }),
      makeTeam({ id: 't-be', name: 'Backend', parentTeamId: 't-eng', memberCount: 2 }),
      makeTeam({ id: 't-fe', name: 'Frontend', parentTeamId: 't-eng', memberCount: 2 }),
      makeTeam({ id: 't-des', name: 'Design', memberCount: 1 }),
    ];

    const tree = buildTeamTree(flat);

    expect(tree.map((n) => n.name)).toEqual(['Design', 'Engineering']);
    expect(tree[1]?.children.map((c) => c.name)).toEqual(['Backend', 'Frontend']);
  });

  it('wouldCreateTeamCycle should detect self-reference and descendant loops', () => {
    const nodes = [
      { id: 'root', parentTeamId: null },
      { id: 'child', parentTeamId: 'root' },
      { id: 'grandchild', parentTeamId: 'child' },
      { id: 'other', parentTeamId: null },
    ];

    expect(wouldCreateTeamCycle(nodes, 'root', 'root')).toBe(true);
    expect(wouldCreateTeamCycle(nodes, 'root', 'grandchild')).toBe(true);
    expect(wouldCreateTeamCycle(nodes, 'child', 'grandchild')).toBe(true);
    expect(wouldCreateTeamCycle(nodes, 'grandchild', 'other')).toBe(false);
  });
});

describe('team service operations', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('createTeam should reject missing parent team in workspace', async () => {
    prismaMock.team.findFirst.mockResolvedValue(null);

    await expect(
      createTeam(workspaceId, {
        name: 'Platform',
        parentTeamId: '550e8400-e29b-41d4-a716-446655440099',
      }),
    ).rejects.toThrow(BadRequestError);
  });

  it('updateTeam should reject cyclic parent assignment', async () => {
    prismaMock.team.findFirst.mockResolvedValue({ id: 'root', workspaceId });
    prismaMock.team.findMany.mockResolvedValue([
      { id: 'root', parentTeamId: null },
      { id: 'child', parentTeamId: 'root' },
    ]);

    await expect(updateTeam(workspaceId, 'root', { parentTeamId: 'child' })).rejects.toThrow(
      BadRequestError,
    );
  });

  it('softDeleteTeam should reject deleting a team with active sub-teams', async () => {
    prismaMock.team.findFirst.mockResolvedValue({
      id: 'root',
      _count: { subTeams: 2 },
    });

    await expect(softDeleteTeam(workspaceId, 'root')).rejects.toThrow(ConflictError);
  });
});
