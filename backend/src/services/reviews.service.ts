import {
  PERMISSIONS,
  REVIEW_CYCLE_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  REVIEW_TYPES,
  type AssignReviewsInput,
  type CreateReviewCycleInput,
  type ListReviewsQuery,
  type Permission,
  type Review360SummaryDto,
  type ReviewCycleDto,
  type ReviewCycleStatus,
  type ReviewDto,
  type ReviewSubmissionStatus,
  type ReviewType,
  type SubmitReviewInput,
  type UpdateReviewCycleInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { notifyReviewCycleAssigned } from './email.service.js';
import { hrPersonInclude, resolveVisibleHrMemberIds, toHrPersonDto } from './hr-scope.js';

export function computeAverageRating(ratings: readonly number[]): number | null {
  if (ratings.length === 0) {
    return null;
  }
  const sum = ratings.reduce((acc, value) => acc + value, 0);
  return Math.round((sum / ratings.length) * 100) / 100;
}

function toReviewCycleDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string;
  status: string;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
  reviews: ReadonlyArray<{ status: string }>;
}): ReviewCycleDto {
  const totalReviews = row.reviews.length;
  const submittedReviews = row.reviews.filter(
    (r) => r.status === REVIEW_SUBMISSION_STATUSES.SUBMITTED,
  ).length;

  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    description: row.description,
    startDate: row.startDate,
    endDate: row.endDate,
    status: row.status as ReviewCycleStatus,
    totalReviews,
    submittedReviews,
    createdById: row.createdById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const reviewInclude = {
  cycle: { select: { name: true } },
  reviewee: { include: hrPersonInclude },
  reviewer: { include: hrPersonInclude },
} as const;

function toReviewDto(
  row: {
    id: string;
    workspaceId: string;
    cycleId: string;
    revieweeId: string;
    reviewerId: string;
    reviewType: string;
    status: string;
    rating: number | null;
    strengths: string | null;
    improvements: string | null;
    summary: string | null;
    isAnonymous: boolean;
    submittedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    cycle: { name: string };
    reviewee: {
      id: string;
      user: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email: string;
        avatarUrl: string | null;
      };
    };
    reviewer: {
      id: string;
      user: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email: string;
        avatarUrl: string | null;
      };
    };
  },
  maskReviewer: boolean,
): ReviewDto {
  const hideReviewerIdentity = maskReviewer && row.isAnonymous;
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    cycleId: row.cycleId,
    cycleName: row.cycle.name,
    revieweeId: row.revieweeId,
    reviewee: toHrPersonDto(row.reviewee),
    reviewerId: hideReviewerIdentity ? null : row.reviewerId,
    reviewer: hideReviewerIdentity ? null : toHrPersonDto(row.reviewer),
    reviewType: row.reviewType as ReviewType,
    status: row.status as ReviewSubmissionStatus,
    rating: row.rating,
    strengths: row.strengths,
    improvements: row.improvements,
    summary: row.summary,
    isAnonymous: row.isAnonymous,
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listReviewCycles(workspaceId: string): Promise<ReviewCycleDto[]> {
  const rows = await prisma.reviewCycle.findMany({
    where: { workspaceId, deletedAt: null },
    include: {
      reviews: {
        where: { deletedAt: null },
        select: { status: true },
      },
    },
    orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
  });

  return rows.map(toReviewCycleDto);
}

export async function createReviewCycle(
  workspaceId: string,
  creatorMemberId: string,
  input: CreateReviewCycleInput,
): Promise<ReviewCycleDto> {
  const created = await prisma.reviewCycle.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status ?? REVIEW_CYCLE_STATUSES.DRAFT,
      createdById: creatorMemberId,
    },
    include: {
      reviews: {
        select: { status: true },
      },
    },
  });

  return toReviewCycleDto(created);
}

export async function updateReviewCycle(
  workspaceId: string,
  cycleId: string,
  input: UpdateReviewCycleInput,
): Promise<ReviewCycleDto> {
  const existing = await prisma.reviewCycle.findFirst({
    where: { id: cycleId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Review cycle');
  }

  const nextStart = input.startDate ?? existing.startDate;
  const nextEnd = input.endDate ?? existing.endDate;
  if (nextEnd < nextStart) {
    throw new BadRequestError('End date must be on or after start date');
  }

  const updated = await prisma.reviewCycle.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      startDate: nextStart,
      endDate: nextEnd,
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: {
      reviews: {
        where: { deletedAt: null },
        select: { status: true },
      },
    },
  });

  return toReviewCycleDto(updated);
}

export async function assignReviewsToCycle(
  workspaceId: string,
  cycleId: string,
  input: AssignReviewsInput,
): Promise<ReviewDto[]> {
  const cycle = await prisma.reviewCycle.findFirst({
    where: { id: cycleId, workspaceId, deletedAt: null },
  });
  if (!cycle) {
    throw new NotFoundError('Review cycle');
  }
  if (cycle.status === REVIEW_CYCLE_STATUSES.CLOSED) {
    throw new BadRequestError('Cannot assign reviews in a closed cycle');
  }

  const allMemberIds = new Set<string>();
  for (const entry of input.assignments) {
    allMemberIds.add(entry.revieweeId);
    if (entry.managerId) {
      allMemberIds.add(entry.managerId);
    }
    for (const peerId of entry.peerIds ?? []) {
      allMemberIds.add(peerId);
    }
  }

  const validMembers = await prisma.member.findMany({
    where: {
      workspaceId,
      id: { in: Array.from(allMemberIds) },
      deletedAt: null,
    },
    include: { user: { select: { email: true } } },
  });

  if (validMembers.length !== allMemberIds.size) {
    throw new BadRequestError('One or more selected members were not found in this workspace');
  }

  const emailByMemberId = new Map(validMembers.map((m) => [m.id, m.user.email]));
  const rowsToCreate: Array<{
    workspaceId: string;
    cycleId: string;
    revieweeId: string;
    reviewerId: string;
    reviewType: ReviewType;
    isAnonymous: boolean;
  }> = [];

  for (const entry of input.assignments) {
    if (entry.includeSelf !== false) {
      rowsToCreate.push({
        workspaceId,
        cycleId,
        revieweeId: entry.revieweeId,
        reviewerId: entry.revieweeId,
        reviewType: REVIEW_TYPES.SELF,
        isAnonymous: false,
      });
    }
    if (entry.managerId && entry.managerId !== entry.revieweeId) {
      rowsToCreate.push({
        workspaceId,
        cycleId,
        revieweeId: entry.revieweeId,
        reviewerId: entry.managerId,
        reviewType: REVIEW_TYPES.MANAGER,
        isAnonymous: false,
      });
    }
    const uniquePeers = Array.from(new Set(entry.peerIds ?? []));
    for (const peerId of uniquePeers) {
      if (peerId !== entry.revieweeId && peerId !== entry.managerId) {
        rowsToCreate.push({
          workspaceId,
          cycleId,
          revieweeId: entry.revieweeId,
          reviewerId: peerId,
          reviewType: REVIEW_TYPES.PEER,
          isAnonymous: true,
        });
      }
    }
  }

  if (rowsToCreate.length > 0) {
    await prisma.review.createMany({
      data: rowsToCreate,
      skipDuplicates: true,
    });
  }

  const assignedEmails = Array.from(
    new Set(
      rowsToCreate
        .map((r) => emailByMemberId.get(r.reviewerId))
        .filter((email): email is string => Boolean(email)),
    ),
  );

  if (assignedEmails.length > 0 && cycle.status === REVIEW_CYCLE_STATUSES.ACTIVE) {
    await notifyReviewCycleAssigned({
      cycleName: cycle.name,
      startDate: cycle.startDate,
      endDate: cycle.endDate,
      recipientEmails: assignedEmails,
    });
  }

  const createdRows = await prisma.review.findMany({
    where: { workspaceId, cycleId, deletedAt: null },
    include: reviewInclude,
    orderBy: [{ createdAt: 'desc' }],
  });

  return createdRows.map((row) => toReviewDto(row, false));
}

export async function listReviews(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  query: ListReviewsQuery = {},
): Promise<ReviewDto[]> {
  const hasHrManage = permissions.includes(PERMISSIONS.HR_MANAGE);

  const rows = await prisma.review.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(query.cycleId ? { cycleId: query.cycleId } : {}),
      ...(query.role === 'reviewer'
        ? { reviewerId: actorMemberId }
        : query.role === 'reviewee'
          ? { revieweeId: actorMemberId, status: REVIEW_SUBMISSION_STATUSES.SUBMITTED }
          : hasHrManage
            ? {}
            : {
                OR: [
                  { reviewerId: actorMemberId },
                  { revieweeId: actorMemberId, status: REVIEW_SUBMISSION_STATUSES.SUBMITTED },
                ],
              }),
    },
    include: reviewInclude,
    orderBy: [{ createdAt: 'desc' }],
  });

  return rows.map((row) => {
    const mask = row.reviewerId !== actorMemberId && !hasHrManage;
    return toReviewDto(row, mask);
  });
}

export async function submitReview(
  workspaceId: string,
  reviewId: string,
  reviewerMemberId: string,
  input: SubmitReviewInput,
): Promise<ReviewDto> {
  const existing = await prisma.review.findFirst({
    where: { id: reviewId, workspaceId, deletedAt: null },
    include: { cycle: { select: { status: true } } },
  });

  if (!existing) {
    throw new NotFoundError('Review assignment');
  }
  if (existing.reviewerId !== reviewerMemberId) {
    throw new ForbiddenError('You can only submit reviews assigned to you');
  }
  if (existing.cycle.status !== REVIEW_CYCLE_STATUSES.ACTIVE) {
    throw new BadRequestError('Feedback can only be submitted during an active review cycle');
  }

  const updated = await prisma.review.update({
    where: { id: existing.id },
    data: {
      rating: input.rating,
      strengths: input.strengths,
      improvements: input.improvements,
      summary: input.summary ?? null,
      status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
      submittedAt: new Date(),
    },
    include: reviewInclude,
  });

  return toReviewDto(updated, false);
}

export async function getCycle360Summary(
  workspaceId: string,
  cycleId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  requestedRevieweeId?: string,
): Promise<Review360SummaryDto> {
  const targetRevieweeId = requestedRevieweeId ?? actorMemberId;

  await resolveVisibleHrMemberIds(
    workspaceId,
    actorMemberId,
    permissions,
    requestedRevieweeId ? undefined : 'self',
    targetRevieweeId,
  );

  const [cycle, reviewee, submittedRows] = await Promise.all([
    prisma.reviewCycle.findFirst({
      where: { id: cycleId, workspaceId, deletedAt: null },
      select: { id: true, name: true },
    }),
    prisma.member.findFirst({
      where: { id: targetRevieweeId, workspaceId, deletedAt: null },
      include: hrPersonInclude,
    }),
    prisma.review.findMany({
      where: {
        workspaceId,
        cycleId,
        revieweeId: targetRevieweeId,
        status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
        deletedAt: null,
      },
      include: reviewInclude,
      orderBy: [{ reviewType: 'asc' }, { submittedAt: 'desc' }],
    }),
  ]);

  if (!cycle) {
    throw new NotFoundError('Review cycle');
  }
  if (!reviewee) {
    throw new NotFoundError('Reviewee member');
  }

  const allRatings = submittedRows
    .map((r) => r.rating)
    .filter((rating): rating is number => typeof rating === 'number');
  const selfRatings = submittedRows
    .filter((r) => r.reviewType === REVIEW_TYPES.SELF)
    .map((r) => r.rating)
    .filter((rating): rating is number => typeof rating === 'number');
  const managerRatings = submittedRows
    .filter((r) => r.reviewType === REVIEW_TYPES.MANAGER)
    .map((r) => r.rating)
    .filter((rating): rating is number => typeof rating === 'number');
  const peerRatings = submittedRows
    .filter((r) => r.reviewType === REVIEW_TYPES.PEER)
    .map((r) => r.rating)
    .filter((rating): rating is number => typeof rating === 'number');

  return {
    cycleId: cycle.id,
    cycleName: cycle.name,
    revieweeId: reviewee.id,
    reviewee: toHrPersonDto(reviewee),
    overallAverageRating: computeAverageRating(allRatings),
    selfRating: selfRatings[0] ?? null,
    managerAverageRating: computeAverageRating(managerRatings),
    peerAverageRating: computeAverageRating(peerRatings),
    totalSubmitted: submittedRows.length,
    peerCount: peerRatings.length,
    reviews: submittedRows.map((row) => toReviewDto(row, true)),
  };
}
