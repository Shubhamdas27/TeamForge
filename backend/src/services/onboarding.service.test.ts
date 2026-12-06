import { ONBOARDING_STATUSES, PERMISSIONS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError } from '../utils/errors.js';

const { prismaMock, emailMock } = vi.hoisted(() => ({
  prismaMock: {
    onboardingChecklist: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    checklistItem: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  emailMock: {
    notifyOnboardingAssigned: vi.fn().mockResolvedValue(undefined),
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
  notifyOnboardingAssigned: emailMock.notifyOnboardingAssigned,
}));

import {
  assignOnboardingChecklist,
  computeChecklistProgress,
  toggleChecklistItem,
} from './onboarding.service.js';

describe('onboarding progress & service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const adminMemberId = '550e8400-e29b-41d4-a716-446655440010';
  const hireMemberId = '550e8400-e29b-41d4-a716-446655440011';
  const otherMemberId = '550e8400-e29b-41d4-a716-446655440012';
  const templateId = '550e8400-e29b-41d4-a716-446655440200';
  const checklistId = '550e8400-e29b-41d4-a716-446655440201';
  const itemId = '550e8400-e29b-41d4-a716-446655440301';

  const makeItemRow = (id: string, title: string, isCompleted: boolean) => ({
    id,
    workspaceId,
    checklistId,
    title,
    description: null,
    category: 'IT Setup',
    sortOrder: 0,
    dueDaysOffset: 1,
    isCompleted,
    completedAt: isCompleted ? new Date('2026-12-01T12:00:00.000Z') : null,
    completedById: isCompleted ? hireMemberId : null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T12:00:00.000Z'),
  });

  const makeChecklistRow = (items: Array<ReturnType<typeof makeItemRow>>, status: string) => ({
    id: checklistId,
    workspaceId,
    title: 'Engineering Onboarding',
    description: 'First week setup',
    isTemplate: false,
    memberId: hireMemberId,
    status,
    assignedById: adminMemberId,
    startDate: '2026-12-01',
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T12:00:00.000Z'),
    member: {
      id: hireMemberId,
      user: {
        id: 'u-hire',
        firstName: 'Jordan',
        lastName: 'Hire',
        email: 'jordan@example.com',
        avatarUrl: null,
      },
    },
    items,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computes checklist completion count, percentage, and status cleanly', () => {
    expect(computeChecklistProgress([])).toEqual({
      completedCount: 0,
      totalCount: 0,
      completionPercentage: 0,
      status: ONBOARDING_STATUSES.NOT_STARTED,
    });
    expect(computeChecklistProgress([{ isCompleted: true }, { isCompleted: false }])).toEqual({
      completedCount: 1,
      totalCount: 2,
      completionPercentage: 50,
      status: ONBOARDING_STATUSES.IN_PROGRESS,
    });
    expect(computeChecklistProgress([{ isCompleted: true }, { isCompleted: true }])).toEqual({
      completedCount: 2,
      totalCount: 2,
      completionPercentage: 100,
      status: ONBOARDING_STATUSES.COMPLETED,
    });
  });

  it('clones template items when assigning an onboarding checklist and sends reminder email', async () => {
    prismaMock.onboardingChecklist.findFirst.mockResolvedValueOnce({
      id: templateId,
      title: 'Engineering Onboarding',
      description: 'First week setup',
      items: [
        makeItemRow('tpl-item-1', 'Setup laptop & SSH keys', false),
        makeItemRow('tpl-item-2', 'Join team standup', false),
      ],
    });
    prismaMock.member.findFirst.mockResolvedValueOnce({
      id: hireMemberId,
      user: {
        id: 'u-hire',
        firstName: 'Jordan',
        lastName: 'Hire',
        email: 'jordan@example.com',
        avatarUrl: null,
      },
    });
    prismaMock.onboardingChecklist.create.mockResolvedValueOnce(
      makeChecklistRow(
        [
          makeItemRow('item-1', 'Setup laptop & SSH keys', false),
          makeItemRow('item-2', 'Join team standup', false),
        ],
        ONBOARDING_STATUSES.NOT_STARTED,
      ),
    );

    const assigned = await assignOnboardingChecklist(workspaceId, adminMemberId, {
      templateId,
      memberId: hireMemberId,
      startDate: '2026-12-01',
    });

    expect(assigned.isTemplate).toBe(false);
    expect(assigned.totalCount).toBe(2);
    expect(assigned.completionPercentage).toBe(0);
    expect(emailMock.notifyOnboardingAssigned).toHaveBeenCalledWith(
      expect.objectContaining({
        checklistTitle: 'Engineering Onboarding',
        recipientEmail: 'jordan@example.com',
        itemCount: 2,
        startDate: '2026-12-01',
      }),
    );
  });

  it('blocks unauthorized item toggles and updates checklist status inside a transaction', async () => {
    prismaMock.checklistItem.findFirst.mockResolvedValue({
      id: itemId,
      checklist: {
        id: checklistId,
        isTemplate: false,
        memberId: hireMemberId,
        deletedAt: null,
      },
    });

    await expect(
      toggleChecklistItem(workspaceId, itemId, otherMemberId, [PERMISSIONS.HR_READ_SELF], true),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: Record<string, unknown>) => Promise<unknown>) => {
        const tx = {
          checklistItem: {
            update: vi.fn().mockResolvedValue({ id: itemId }),
            findMany: vi.fn().mockResolvedValue([{ isCompleted: true }, { isCompleted: true }]),
          },
          onboardingChecklist: {
            update: vi
              .fn()
              .mockResolvedValue(
                makeChecklistRow(
                  [
                    makeItemRow(itemId, 'Setup laptop & SSH keys', true),
                    makeItemRow('item-2', 'Join team standup', true),
                  ],
                  ONBOARDING_STATUSES.COMPLETED,
                ),
              ),
          },
        };
        return callback(tx);
      },
    );

    const updated = await toggleChecklistItem(
      workspaceId,
      itemId,
      hireMemberId,
      [PERMISSIONS.HR_READ_SELF],
      true,
    );

    expect(updated.status).toBe(ONBOARDING_STATUSES.COMPLETED);
    expect(updated.completedCount).toBe(2);
    expect(updated.completionPercentage).toBe(100);
  });
});
