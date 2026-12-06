import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEEDBACK_CATEGORIES } from '../shared/index.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    feedback: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import { createFeedbackEntry, listWorkspaceFeedback } from './feedback.service.js';

describe('feedback service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores validated launch feedback entries and lists recent entries', async () => {
    const createdAt = new Date('2026-12-05T10:00:00.000Z');
    prismaMock.feedback.create.mockResolvedValueOnce({
      id: 'fb-1',
      workspaceId: 'ws-1',
      memberId: 'mem-1',
      category: FEEDBACK_CATEGORIES.FEATURE,
      rating: 5,
      message: 'Love the unified dashboard and chat threads!',
      pagePath: '/dashboard',
      createdAt,
    });

    const created = await createFeedbackEntry('ws-1', 'mem-1', {
      category: FEEDBACK_CATEGORIES.FEATURE,
      rating: 5,
      message: 'Love the unified dashboard and chat threads!',
      pagePath: '/dashboard',
    });

    expect(created).toEqual({
      id: 'fb-1',
      workspaceId: 'ws-1',
      memberId: 'mem-1',
      category: FEEDBACK_CATEGORIES.FEATURE,
      rating: 5,
      message: 'Love the unified dashboard and chat threads!',
      pagePath: '/dashboard',
      createdAt: createdAt.toISOString(),
    });

    prismaMock.feedback.findMany.mockResolvedValueOnce([
      {
        id: 'fb-1',
        workspaceId: 'ws-1',
        memberId: 'mem-1',
        category: FEEDBACK_CATEGORIES.FEATURE,
        rating: 5,
        message: 'Love the unified dashboard and chat threads!',
        pagePath: '/dashboard',
        createdAt,
      },
    ]);

    const listed = await listWorkspaceFeedback('ws-1');
    expect(listed).toHaveLength(1);
    expect(listed[0]?.id).toBe('fb-1');
  });
});
