import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  REVIEW_CYCLE_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  REVIEW_TYPES,
  type Review360SummaryDto,
  type ReviewCycleDto,
  type ReviewDto,
} from '../../shared';

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ getToken: vi.fn().mockResolvedValue('test-token'), isSignedIn: true }),
}));

import { ReviewsPanel } from './reviews-panel';

afterEach(() => {
  cleanup();
});

describe('ReviewsPanel', () => {
  const sampleCycle: ReviewCycleDto = {
    id: 'cyc-1',
    workspaceId: 'ws-1',
    name: 'Q4 2026 Review',
    description: 'Year-end performance check-in',
    startDate: '2026-12-01',
    endDate: '2026-12-20',
    status: REVIEW_CYCLE_STATUSES.ACTIVE,
    totalReviews: 4,
    submittedReviews: 2,
    createdById: 'm-hr',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  const assignedReview: ReviewDto = {
    id: 'rev-pending',
    workspaceId: 'ws-1',
    cycleId: 'cyc-1',
    cycleName: 'Q4 2026 Review',
    revieweeId: 'm-1',
    reviewee: {
      memberId: 'm-1',
      userId: 'u-1',
      name: 'Alex Engineer',
      email: 'alex@example.com',
      avatarUrl: null,
    },
    reviewerId: 'm-1',
    reviewer: {
      memberId: 'm-1',
      userId: 'u-1',
      name: 'Alex Engineer',
      email: 'alex@example.com',
      avatarUrl: null,
    },
    reviewType: REVIEW_TYPES.SELF,
    status: REVIEW_SUBMISSION_STATUSES.PENDING,
    rating: null,
    strengths: null,
    improvements: null,
    summary: null,
    isAnonymous: false,
    submittedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  const sampleSummary360: Review360SummaryDto = {
    cycleId: 'cyc-1',
    cycleName: 'Q4 2026 Review',
    revieweeId: 'm-1',
    reviewee: assignedReview.reviewee,
    overallAverageRating: 4.5,
    selfRating: 4,
    managerAverageRating: 5,
    peerAverageRating: 4.5,
    totalSubmitted: 2,
    peerCount: 1,
    reviews: [
      {
        ...assignedReview,
        id: 'rev-mgr',
        reviewType: REVIEW_TYPES.MANAGER,
        status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
        rating: 5,
        strengths: 'Consistently ships complex features.',
        improvements: 'Share architecture docs earlier.',
        reviewerId: 'm-mgr',
        reviewer: {
          memberId: 'm-mgr',
          userId: 'u-mgr',
          name: 'Maya Lead',
          email: 'maya@example.com',
          avatarUrl: null,
        },
        submittedAt: '2026-12-01T08:00:00.000Z',
      },
      {
        ...assignedReview,
        id: 'rev-peer',
        reviewType: REVIEW_TYPES.PEER,
        status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
        rating: 4,
        strengths: 'Helpful code reviewer.',
        improvements: 'Communicate sprint blockers faster.',
        reviewerId: null,
        reviewer: null,
        isAnonymous: true,
        submittedAt: '2026-12-01T09:00:00.000Z',
      },
    ],
  };

  it('opens assigned review form and renders anonymized peer feedback in the 360 summary', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ReviewsPanel
          cycles={[sampleCycle]}
          isCyclesLoading={false}
          selectedCycleId="cyc-1"
          onSelectCycle={vi.fn()}
          myAssignedReviews={[assignedReview]}
          summary360={sampleSummary360}
          isSummaryLoading={false}
          summaryRevieweeId="m-1"
          onSelectSummaryReviewee={vi.fn()}
          members={[]}
          canManageHr={false}
          canViewTeamOrAll={false}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('360° Feedback View')).toBeInTheDocument();
    expect(screen.getByText('Peer Avg (1)')).toBeInTheDocument();
    expect(screen.getByText('Anonymous Peer Feedback')).toBeInTheDocument();
    expect(screen.getByText('MANAGER — Maya Lead')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Write Review' }));
    expect(screen.getByRole('button', { name: 'Submit Feedback' })).toBeInTheDocument();
  });
});
