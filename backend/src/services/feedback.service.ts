import {
  FEEDBACK_CATEGORIES,
  type CreateFeedbackInput,
  type FeedbackCategory,
  type FeedbackDto,
} from '../shared/index.js';
import { logger } from '../config/logger.js';
import { prisma } from '../lib/prisma.js';

function normalizeFeedbackCategory(category: string): FeedbackCategory {
  switch (category) {
    case FEEDBACK_CATEGORIES.BUG:
    case FEEDBACK_CATEGORIES.FEATURE:
    case FEEDBACK_CATEGORIES.GENERAL:
      return category;
    default:
      return FEEDBACK_CATEGORIES.GENERAL;
  }
}

export async function createFeedbackEntry(
  workspaceId: string,
  memberId: string,
  input: CreateFeedbackInput,
): Promise<FeedbackDto> {
  const created = await prisma.feedback.create({
    data: {
      workspaceId,
      memberId,
      category: input.category,
      rating: input.rating ?? null,
      message: input.message,
      pagePath: input.pagePath ?? null,
    },
  });

  logger.info(
    { workspaceId, memberId, category: created.category, rating: created.rating },
    'User feedback recorded for v2 prioritization',
  );

  return {
    id: created.id,
    workspaceId: created.workspaceId,
    memberId: created.memberId,
    category: normalizeFeedbackCategory(created.category),
    rating: created.rating,
    message: created.message,
    pagePath: created.pagePath,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listWorkspaceFeedback(workspaceId: string): Promise<FeedbackDto[]> {
  const items = await prisma.feedback.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return items.map((item) => ({
    id: item.id,
    workspaceId: item.workspaceId,
    memberId: item.memberId,
    category: normalizeFeedbackCategory(item.category),
    rating: item.rating,
    message: item.message,
    pagePath: item.pagePath,
    createdAt: item.createdAt.toISOString(),
  }));
}
