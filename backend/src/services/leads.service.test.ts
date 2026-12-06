import { LEAD_ACTIVITY_TYPES, LEAD_SOURCES, LEAD_STAGE_COLORS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError } from '../utils/errors.js';

const { prismaMock, emailMock } = vi.hoisted(() => ({
  prismaMock: {
    pipelineStage: {
      count: vi.fn(),
      createMany: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    customField: {
      findMany: vi.fn(),
    },
    leadScoringRule: {
      count: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
    },
    lead: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    leadActivity: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  emailMock: {
    notifyLeadAssigned: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('./email.service.js', () => ({
  sendTransactionalEmail: vi.fn(),
  notifyLeaveRequested: vi.fn(),
  notifyLeaveReviewed: vi.fn(),
  notifyReviewCycleAssigned: vi.fn(),
  notifyOnboardingAssigned: vi.fn(),
  notifyLeadAssigned: emailMock.notifyLeadAssigned,
}));

import {
  computePipelineAnalytics,
  createLead,
  importLeadsBatch,
  moveLeadStage,
  serializeLeadsToCsv,
} from './leads.service.js';

describe('leads.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const creatorId = '550e8400-e29b-41d4-a716-446655440010';
  const assigneeId = '550e8400-e29b-41d4-a716-446655440011';
  const stageNewId = '550e8400-e29b-41d4-a716-446655440020';
  const stageWonId = '550e8400-e29b-41d4-a716-446655440021';
  const leadId = '550e8400-e29b-41d4-a716-446655440030';

  const makePerson = (id: string, name: string, email: string) => ({
    id,
    user: {
      id: `user-${id}`,
      firstName: name,
      lastName: 'Rep',
      email,
      avatarUrl: null,
    },
  });

  const makeLeadRow = (overrides: Record<string, unknown> = {}) => ({
    id: leadId,
    workspaceId,
    name: 'Jane Buyer',
    email: 'jane@acme.com',
    phone: '+1-555-0100',
    company: 'Acme Corp',
    title: 'VP Ops',
    source: LEAD_SOURCES.REFERRAL,
    estimatedValue: 8000,
    currency: 'USD',
    stageId: stageNewId,
    position: 0,
    assigneeId,
    score: 60,
    manualScoreOverride: null,
    customFields: { segment: 'Enterprise' },
    notes: 'Warm intro',
    stageEnteredAt: new Date('2026-12-01T00:00:00.000Z'),
    wonAt: null,
    lostAt: null,
    lostReason: null,
    createdById: creatorId,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    stage: { id: stageNewId, name: 'New', color: LEAD_STAGE_COLORS.INDIGO },
    assignee: makePerson(assigneeId, 'Sam', 'sam@example.com'),
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should enforce required custom fields, compute score, log activity, and notify assignee on createLead', async () => {
    prismaMock.pipelineStage.count.mockResolvedValue(1);
    prismaMock.pipelineStage.findFirst.mockResolvedValueOnce({
      id: stageNewId,
      name: 'New',
      isWon: false,
      isLost: false,
    });
    prismaMock.customField.findMany.mockResolvedValueOnce([
      {
        id: 'cf-1',
        workspaceId,
        name: 'Segment',
        key: 'segment',
        fieldType: 'text',
        options: [],
        isRequired: true,
        position: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    prismaMock.leadScoringRule.count.mockResolvedValueOnce(1);
    prismaMock.leadScoringRule.findMany.mockResolvedValueOnce([]);
    prismaMock.member.findFirst.mockResolvedValueOnce(
      makePerson(assigneeId, 'Sam', 'sam@example.com'),
    );

    await expect(
      createLead(workspaceId, creatorId, { name: 'Jane Buyer', assigneeId }),
    ).rejects.toThrow(BadRequestError);

    prismaMock.pipelineStage.findFirst.mockResolvedValueOnce({
      id: stageNewId,
      name: 'New',
      isWon: false,
      isLost: false,
    });
    prismaMock.customField.findMany.mockResolvedValueOnce([]);
    prismaMock.leadScoringRule.count.mockResolvedValueOnce(1);
    prismaMock.leadScoringRule.findMany.mockResolvedValueOnce([
      {
        id: 'r-1',
        workspaceId,
        name: 'Referral',
        field: 'source',
        operator: 'equals',
        value: 'referral',
        points: 20,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    prismaMock.member.findFirst.mockResolvedValueOnce(
      makePerson(assigneeId, 'Sam', 'sam@example.com'),
    );
    prismaMock.lead.findFirst.mockResolvedValueOnce({ position: 0 });

    const createdRow = makeLeadRow({ score: 20 });
    const txMock = {
      lead: { create: vi.fn().mockResolvedValue(createdRow) },
      leadActivity: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<typeof createdRow>) => callback(txMock),
    );

    const created = await createLead(workspaceId, creatorId, {
      name: 'Jane Buyer',
      source: LEAD_SOURCES.REFERRAL,
      assigneeId,
    });

    expect(created.score).toBe(20);
    const createdActivityArg = txMock.leadActivity.create.mock.calls[0]?.[0] as {
      data: { type: string };
    };
    expect(createdActivityArg.data.type).toBe(LEAD_ACTIVITY_TYPES.CREATED);
    expect(emailMock.notifyLeadAssigned).toHaveBeenCalledWith({
      leadName: 'Jane Buyer',
      company: 'Acme Corp',
      stageName: 'New',
      assigneeName: 'Sam Rep',
      assigneeEmail: 'sam@example.com',
    });
  });

  it('should transition stage cleanly and record stage_changed dwell duration', async () => {
    const fourHoursAgo = new Date(Date.now() - 4 * 3_600_000);
    prismaMock.lead.findFirst.mockResolvedValueOnce({
      id: leadId,
      stageId: stageNewId,
      position: 0,
      stageEnteredAt: fourHoursAgo,
      lostReason: null,
      stage: { id: stageNewId, name: 'New' },
    });
    prismaMock.pipelineStage.findFirst.mockResolvedValueOnce({
      id: stageWonId,
      name: 'Won',
      isWon: true,
      isLost: false,
    });
    prismaMock.lead.findFirst.mockResolvedValueOnce(null);

    const txMock = {
      lead: {
        update: vi.fn().mockResolvedValue(
          makeLeadRow({
            stageId: stageWonId,
            wonAt: new Date(),
            stage: { id: stageWonId, name: 'Won', color: LEAD_STAGE_COLORS.EMERALD },
          }),
        ),
      },
      leadActivity: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<unknown>) => callback(txMock),
    );

    const moved = await moveLeadStage(workspaceId, creatorId, leadId, {
      stageId: stageWonId,
    });

    expect(moved.stageName).toBe('Won');
    const actCreate = txMock.leadActivity.create.mock.calls[0]?.[0] as {
      data: {
        type: string;
        metadata: { fromStageId: string; toStageId: string; durationMs: number };
      };
    };
    expect(actCreate.data.type).toBe(LEAD_ACTIVITY_TYPES.STAGE_CHANGED);
    expect(actCreate.data.metadata.fromStageId).toBe(stageNewId);
    expect(actCreate.data.metadata.toStageId).toBe(stageWonId);
    expect(actCreate.data.metadata.durationMs).toBeGreaterThanOrEqual(3_600_000);
  });

  it('should import valid CSV rows, skip invalid rows with row numbers, and escape CSV formulas on export', async () => {
    prismaMock.pipelineStage.count.mockResolvedValueOnce(1);
    prismaMock.pipelineStage.findMany.mockResolvedValueOnce([
      {
        id: stageNewId,
        workspaceId,
        name: 'New',
        slug: 'new',
        color: LEAD_STAGE_COLORS.INDIGO,
        position: 0,
        isDefault: true,
        isWon: false,
        isLost: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    prismaMock.lead.groupBy.mockResolvedValueOnce([]);
    prismaMock.leadScoringRule.count.mockResolvedValueOnce(1);
    prismaMock.leadScoringRule.findMany.mockResolvedValueOnce([]);

    const importedRow = makeLeadRow({
      source: LEAD_SOURCES.CSV_IMPORT,
      assignee: null,
      assigneeId: null,
    });
    const txMock = {
      lead: { create: vi.fn().mockResolvedValue(importedRow) },
      leadActivity: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<typeof importedRow>) => callback(txMock),
    );

    const report = await importLeadsBatch(workspaceId, creatorId, {
      rows: [
        { name: 'Jane Buyer', email: 'jane@acme.com', stageName: 'New' },
        { name: 'Bad Email Lead', email: 'not-an-email' },
      ],
    });

    expect(report.importedCount).toBe(1);
    expect(report.skippedCount).toBe(1);
    expect(report.errors).toEqual([{ row: 2, reason: 'Invalid email "not-an-email"' }]);

    const csv = serializeLeadsToCsv(
      [
        {
          id: leadId,
          workspaceId,
          name: '=HYPERLINK("bad")',
          email: 'a@acme.com',
          phone: null,
          company: 'Acme, Inc.',
          title: null,
          source: LEAD_SOURCES.MANUAL,
          estimatedValue: 5000,
          currency: 'USD',
          stageId: stageNewId,
          stageName: 'New',
          stageColor: LEAD_STAGE_COLORS.INDIGO,
          position: 0,
          assigneeId: null,
          assignee: null,
          score: 10,
          manualScoreOverride: null,
          customFields: {},
          notes: null,
          stageEnteredAt: '2026-12-01T00:00:00.000Z',
          wonAt: null,
          lostAt: null,
          lostReason: null,
          createdById: null,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      [],
    );

    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain('"Acme, Inc."');
  });

  it('should compute conversion funnel, win rate, and average stage dwell hours accurately', () => {
    const nowMs = new Date('2026-12-02T12:00:00.000Z').getTime();
    const stageLostId = '550e8400-e29b-41d4-a716-446655440022';

    const stages = [
      {
        id: stageNewId,
        workspaceId,
        name: 'New',
        slug: 'new',
        color: LEAD_STAGE_COLORS.INDIGO,
        position: 0,
        isDefault: true,
        isWon: false,
        isLost: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: stageWonId,
        workspaceId,
        name: 'Won',
        slug: 'won',
        color: LEAD_STAGE_COLORS.EMERALD,
        position: 1,
        isDefault: false,
        isWon: true,
        isLost: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: stageLostId,
        workspaceId,
        name: 'Lost',
        slug: 'lost',
        color: LEAD_STAGE_COLORS.ROSE,
        position: 2,
        isDefault: false,
        isWon: false,
        isLost: true,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ];

    const analytics = computePipelineAnalytics(
      stages,
      [
        {
          stageId: stageNewId,
          estimatedValue: 4000,
          score: 30,
          source: LEAD_SOURCES.MANUAL,
          stageEnteredAt: new Date(nowMs - 4 * 3_600_000),
          wonAt: null,
          lostAt: null,
        },
        {
          stageId: stageWonId,
          estimatedValue: 10000,
          score: 80,
          source: LEAD_SOURCES.REFERRAL,
          stageEnteredAt: new Date(nowMs - 2 * 3_600_000),
          wonAt: new Date(nowMs - 2 * 3_600_000),
          lostAt: null,
        },
        {
          stageId: stageLostId,
          estimatedValue: 2000,
          score: 10,
          source: LEAD_SOURCES.OUTBOUND,
          stageEnteredAt: new Date(nowMs - 1 * 3_600_000),
          wonAt: null,
          lostAt: new Date(nowMs - 1 * 3_600_000),
        },
      ],
      [{ metadata: { fromStageId: stageNewId, durationMs: 6 * 3_600_000 } }],
      nowMs,
    );

    expect(analytics.totalLeads).toBe(3);
    expect(analytics.wonLeads).toBe(1);
    expect(analytics.lostLeads).toBe(1);
    expect(analytics.winRate).toBe(50);
    expect(analytics.totalPipelineValue).toBe(16000);
    expect(analytics.wonValue).toBe(10000);

    const newStageStats = analytics.stages.find((s) => s.stageId === stageNewId);
    // (6h historical transition + 4h active dwell) / 2 = 5.0h
    expect(newStageStats?.avgTimeHours).toBe(5);
    expect(newStageStats?.conversionRate).toBe(66.7);
  });
});
