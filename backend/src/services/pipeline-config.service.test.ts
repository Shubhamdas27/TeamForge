import { DEFAULT_PIPELINE_STAGES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    pipelineStage: {
      count: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    lead: {
      count: vi.fn(),
      groupBy: vi.fn(),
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
  deletePipelineStage,
  ensureDefaultPipelineStages,
  reorderPipelineStages,
} from './pipeline-config.service.js';

describe('pipeline-config.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const stageA = '550e8400-e29b-41d4-a716-446655440010';
  const stageB = '550e8400-e29b-41d4-a716-446655440011';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should seed default stages when workspace has none', async () => {
    prismaMock.pipelineStage.count.mockResolvedValueOnce(0);
    await ensureDefaultPipelineStages(workspaceId);
    expect(prismaMock.pipelineStage.createMany).toHaveBeenCalledTimes(1);

    const createCall = prismaMock.pipelineStage.createMany.mock.calls[0]?.[0] as {
      data: unknown[];
    };
    expect(createCall.data).toHaveLength(DEFAULT_PIPELINE_STAGES.length);
  });

  it('should reject incomplete stage reorder list and update positions when valid', async () => {
    prismaMock.pipelineStage.findMany.mockResolvedValueOnce([{ id: stageA }, { id: stageB }]);
    await expect(reorderPipelineStages(workspaceId, { stageIds: [stageA] })).rejects.toThrow(
      BadRequestError,
    );

    prismaMock.pipelineStage.findMany.mockResolvedValueOnce([{ id: stageA }, { id: stageB }]);
    prismaMock.pipelineStage.count.mockResolvedValueOnce(2);
    prismaMock.pipelineStage.findMany.mockResolvedValueOnce([
      {
        id: stageB,
        workspaceId,
        name: 'Contacted',
        slug: 'contacted',
        color: 'blue',
        position: 0,
        isDefault: false,
        isWon: false,
        isLost: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: stageA,
        workspaceId,
        name: 'New',
        slug: 'new',
        color: 'indigo',
        position: 1,
        isDefault: true,
        isWon: false,
        isLost: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    prismaMock.lead.groupBy.mockResolvedValueOnce([]);
    prismaMock.$transaction.mockResolvedValueOnce([]);

    const reordered = await reorderPipelineStages(workspaceId, { stageIds: [stageB, stageA] });
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(reordered[0]?.id).toBe(stageB);
  });

  it('should block deleting stages with active leads and soft-delete empty stages cleanly', async () => {
    prismaMock.pipelineStage.count.mockResolvedValueOnce(3);
    prismaMock.pipelineStage.findFirst.mockResolvedValueOnce({ id: stageA, isDefault: false });
    prismaMock.lead.count.mockResolvedValueOnce(4);

    await expect(deletePipelineStage(workspaceId, stageA)).rejects.toThrow(ConflictError);

    prismaMock.pipelineStage.count.mockResolvedValueOnce(3);
    prismaMock.pipelineStage.findFirst.mockResolvedValueOnce({ id: stageA, isDefault: true });
    prismaMock.lead.count.mockResolvedValueOnce(0);

    const txMock = {
      pipelineStage: {
        update: vi.fn().mockResolvedValue({}),
        findFirst: vi.fn().mockResolvedValue({ id: stageB }),
      },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<void>) => callback(txMock),
    );

    await deletePipelineStage(workspaceId, stageA);
    expect(txMock.pipelineStage.update).toHaveBeenCalledTimes(2);
  });
});
