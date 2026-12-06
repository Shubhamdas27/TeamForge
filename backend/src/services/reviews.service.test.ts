import {
  PERMISSIONS,
  REVIEW_CYCLE_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  REVIEW_TYPES,
} from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const { prismaMock, emailMock } = vi.hoisted(() => ({
  prismaMock: {
    reviewCycle: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    review: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
  },
  emailMock: {
    notifyReviewCycleAssigned: vi.fn().mockResolvedValue(undefined),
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
  notifyReviewCycleAssigned: emailMock.notifyReviewCycleAssigned,
  notifyOnboardingAssigned: vi.fn(),
}));

import {
  assignReviewsToCycle,
  computeAverageRating,
  getCycle360Summary,
  submitReview,
} from './reviews.service.js';

describe('reviews helpers & 360 feedback service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const cycleId = '550e8400-e29b-41d4-a716-446655440100';
  const revieweeId = '550e8400-e29b-41d4-a716-446655440010';
  const managerId = '550e8400-e29b-41d4-a716-446655440011';
  const peerId = '550e8400-e29b-41d4-a716-446655440012';

  const makePerson = (id: string, firstName: string, email: string) => ({
    id,
    user: {
      id: `user-${id}`,
      firstName,
      lastName: 'User',
      email,
      avatarUrl: null,
    },
  });

  const makeReviewRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'rev-1',
    workspaceId,
    cycleId,
    revieweeId,
    reviewerId: peerId,
    reviewType: REVIEW_TYPES.PEER,
    status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
    rating: 5,
    strengths: 'Strong ownership',
    improvements: 'Delegate more often',
    summary: 'Great teammate',
    isAnonymous: true,
    submittedAt: new Date('2026-12-01T10:00:00.000Z'),
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    cycle: { name: 'Q4 2026 Performance' },
    reviewee: makePerson(revieweeId, 'Alex', 'alex@example.com'),
    reviewer: makePerson(peerId, 'Pat', 'pat@example.com'),
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computes rounded average ratings and handles empty input', () => {
    expect(computeAverageRating([])).toBeNull();
    expect(computeAverageRating([4, 5, 4])).toBe(4.33);
  });

  it('assigns self/manager/peer slots, deduplicates peer overlaps, and dispatches notification for active cycles', async () => {
    prismaMock.reviewCycle.findFirst.mockResolvedValueOnce({
      id: cycleId,
      workspaceId,
      name: 'Q4 2026 Performance',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      status: REVIEW_CYCLE_STATUSES.CLOSED,
    });

    await expect(
      assignReviewsToCycle(workspaceId, cycleId, {
        assignments: [{ revieweeId, includeSelf: true }],
      }),
    ).rejects.toThrow(BadRequestError);

    prismaMock.reviewCycle.findFirst.mockResolvedValueOnce({
      id: cycleId,
      workspaceId,
      name: 'Q4 2026 Performance',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      status: REVIEW_CYCLE_STATUSES.ACTIVE,
    });
    prismaMock.member.findMany.mockResolvedValueOnce([
      { id: revieweeId, user: { email: 'alex@example.com' } },
      { id: managerId, user: { email: 'maya@example.com' } },
      { id: peerId, user: { email: 'pat@example.com' } },
    ]);
    prismaMock.review.createMany.mockResolvedValueOnce({ count: 3 });
    prismaMock.review.findMany.mockResolvedValueOnce([
      makeReviewRow({ reviewType: REVIEW_TYPES.SELF, reviewerId: revieweeId, isAnonymous: false }),
      makeReviewRow({
        reviewType: REVIEW_TYPES.MANAGER,
        reviewerId: managerId,
        isAnonymous: false,
      }),
      makeReviewRow({ reviewType: REVIEW_TYPES.PEER, reviewerId: peerId, isAnonymous: true }),
    ]);

    const created = await assignReviewsToCycle(workspaceId, cycleId, {
      assignments: [
        {
          revieweeId,
          includeSelf: true,
          managerId,
          // Includes duplicate/self/manager overlap intentionally to verify deduplication
          peerIds: [peerId, peerId, revieweeId, managerId],
        },
      ],
    });

    expect(created).toHaveLength(3);
    expect(prismaMock.review.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          reviewerId: revieweeId,
          reviewType: REVIEW_TYPES.SELF,
          isAnonymous: false,
        }),
        expect.objectContaining({
          reviewerId: managerId,
          reviewType: REVIEW_TYPES.MANAGER,
          isAnonymous: false,
        }),
        expect.objectContaining({
          reviewerId: peerId,
          reviewType: REVIEW_TYPES.PEER,
          isAnonymous: true,
        }),
      ],
      skipDuplicates: true,
    });
    expect(emailMock.notifyReviewCycleAssigned).toHaveBeenCalledWith(
      expect.objectContaining({
        cycleName: 'Q4 2026 Performance',
        recipientEmails: ['alex@example.com', 'maya@example.com', 'pat@example.com'],
      }),
    );
  });

  it('validates reviewer ownership and active cycle status on submitReview', async () => {
    prismaMock.review.findFirst.mockResolvedValueOnce({
      id: 'rev-1',
      reviewerId: peerId,
      cycle: { status: REVIEW_CYCLE_STATUSES.ACTIVE },
    });

    await expect(
      submitReview(workspaceId, 'rev-1', managerId, {
        rating: 4,
        strengths: 'Clear communication',
        improvements: 'More pairing sessions',
      }),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.review.findFirst.mockResolvedValueOnce({
      id: 'rev-1',
      reviewerId: peerId,
      cycle: { status: REVIEW_CYCLE_STATUSES.DRAFT },
    });

    await expect(
      submitReview(workspaceId, 'rev-1', peerId, {
        rating: 4,
        strengths: 'Clear communication',
        improvements: 'More pairing sessions',
      }),
    ).rejects.toThrow(BadRequestError);

    prismaMock.review.findFirst.mockResolvedValueOnce({
      id: 'rev-1',
      reviewerId: peerId,
      cycle: { status: REVIEW_CYCLE_STATUSES.ACTIVE },
    });
    prismaMock.review.update.mockResolvedValueOnce(makeReviewRow());

    const submitted = await submitReview(workspaceId, 'rev-1', peerId, {
      rating: 5,
      strengths: 'Strong ownership',
      improvements: 'Delegate more often',
      summary: 'Great teammate',
    });

    expect(submitted.status).toBe(REVIEW_SUBMISSION_STATUSES.SUBMITTED);
    expect(submitted.rating).toBe(5);
  });

  it('aggregates 360 averages and strips peer reviewer identity', async () => {
    prismaMock.reviewCycle.findFirst.mockResolvedValueOnce({
      id: cycleId,
      name: 'Q4 2026 Performance',
    });
    prismaMock.member.findFirst.mockResolvedValueOnce(
      makePerson(revieweeId, 'Alex', 'alex@example.com'),
    );
    prismaMock.review.findMany.mockResolvedValueOnce([
      makeReviewRow({
        id: 'rev-self',
        reviewType: REVIEW_TYPES.SELF,
        reviewerId: revieweeId,
        reviewer: makePerson(revieweeId, 'Alex', 'alex@example.com'),
        isAnonymous: false,
        rating: 4,
      }),
      makeReviewRow({
        id: 'rev-mgr',
        reviewType: REVIEW_TYPES.MANAGER,
        reviewerId: managerId,
        reviewer: makePerson(managerId, 'Maya', 'maya@example.com'),
        isAnonymous: false,
        rating: 5,
      }),
      makeReviewRow({
        id: 'rev-peer-1',
        reviewType: REVIEW_TYPES.PEER,
        reviewerId: peerId,
        reviewer: makePerson(peerId, 'Pat', 'pat@example.com'),
        isAnonymous: true,
        rating: 4,
      }),
      makeReviewRow({
        id: 'rev-peer-2',
        reviewType: REVIEW_TYPES.PEER,
        reviewerId: '550e8400-e29b-41d4-a716-446655440013',
        reviewer: makePerson('550e8400-e29b-41d4-a716-446655440013', 'Lee', 'lee@example.com'),
        isAnonymous: true,
        rating: 5,
      }),
    ]);

    const summary = await getCycle360Summary(workspaceId, cycleId, revieweeId, [
      PERMISSIONS.HR_READ_SELF,
    ]);

    expect(summary.overallAverageRating).toBe(4.5);
    expect(summary.selfRating).toBe(4);
    expect(summary.managerAverageRating).toBe(5);
    expect(summary.peerAverageRating).toBe(4.5);
    expect(summary.peerCount).toBe(2);

    const peerItems = summary.reviews.filter((r) => r.reviewType === REVIEW_TYPES.PEER);
    expect(peerItems).toHaveLength(2);
    for (const peerReview of peerItems) {
      expect(peerReview.reviewerId).toBeNull();
      expect(peerReview.reviewer).toBeNull();
    }

    const managerItem = summary.reviews.find((r) => r.reviewType === REVIEW_TYPES.MANAGER);
    expect(managerItem?.reviewerId).toBe(managerId);
    expect(managerItem?.reviewer?.name).toContain('Maya');
  });
});
