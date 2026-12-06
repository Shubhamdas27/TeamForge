import { LEAD_SCORING_FIELDS, LEAD_SCORING_OPERATORS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    leadScoringRule: {
      count: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    lead: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import { computeLeadScore, recalculateWorkspaceLeadScores } from './lead-scoring.service.js';

describe('lead-scoring.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should evaluate rule operators, custom fields, and manual score overrides accurately', () => {
    const rules = [
      {
        field: LEAD_SCORING_FIELDS.EMAIL,
        operator: LEAD_SCORING_OPERATORS.EXISTS,
        value: null,
        points: 15,
        isActive: true,
      },
      {
        field: LEAD_SCORING_FIELDS.ESTIMATED_VALUE,
        operator: LEAD_SCORING_OPERATORS.GTE,
        value: '5000',
        points: 25,
        isActive: true,
      },
      {
        field: LEAD_SCORING_FIELDS.SOURCE,
        operator: LEAD_SCORING_OPERATORS.IN,
        value: 'referral,website',
        points: 20,
        isActive: true,
      },
      {
        field: LEAD_SCORING_FIELDS.ACTIVITY_COUNT,
        operator: LEAD_SCORING_OPERATORS.GTE,
        value: '2',
        points: 10,
        isActive: true,
      },
      {
        field: 'custom:plan_tier',
        operator: LEAD_SCORING_OPERATORS.CONTAINS,
        value: 'enterprise',
        points: 30,
        isActive: true,
      },
      {
        field: LEAD_SCORING_FIELDS.COMPANY,
        operator: LEAD_SCORING_OPERATORS.EQUALS,
        value: 'ignored',
        points: 50,
        isActive: false,
      },
    ];

    const computed = computeLeadScore(
      {
        source: 'referral',
        company: 'Acme Inc',
        email: 'ceo@acme.com',
        phone: null,
        title: 'CEO',
        estimatedValue: 12000,
        customFields: { plan_tier: 'Enterprise Plus' },
        manualScoreOverride: null,
      },
      rules,
      3,
    );

    expect(computed).toBe(100);

    const overridden = computeLeadScore(
      {
        source: 'referral',
        company: 'Acme Inc',
        email: 'ceo@acme.com',
        phone: null,
        title: 'CEO',
        estimatedValue: 12000,
        customFields: {},
        manualScoreOverride: 42,
      },
      rules,
      3,
    );
    expect(overridden).toBe(42);
  });

  it('should recalculate only leads whose computed score changed', async () => {
    prismaMock.leadScoringRule.count.mockResolvedValueOnce(1);
    prismaMock.leadScoringRule.findMany.mockResolvedValueOnce([
      {
        id: 'rule-1',
        workspaceId,
        name: 'Has email',
        field: LEAD_SCORING_FIELDS.EMAIL,
        operator: LEAD_SCORING_OPERATORS.EXISTS,
        value: null,
        points: 25,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    prismaMock.lead.findMany.mockResolvedValueOnce([
      {
        id: 'lead-1',
        source: 'manual',
        company: null,
        email: 'a@acme.com',
        phone: null,
        title: null,
        estimatedValue: 0,
        customFields: {},
        manualScoreOverride: null,
        score: 0,
        _count: { activities: 0 },
      },
      {
        id: 'lead-2',
        source: 'manual',
        company: null,
        email: 'b@acme.com',
        phone: null,
        title: null,
        estimatedValue: 0,
        customFields: {},
        manualScoreOverride: null,
        score: 25,
        _count: { activities: 0 },
      },
    ]);

    const res = await recalculateWorkspaceLeadScores(workspaceId);
    expect(res).toEqual({ updatedCount: 1 });
    expect(prismaMock.lead.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.lead.update).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
      data: { score: 25 },
    });
  });
});
