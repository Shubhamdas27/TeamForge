import { useState, type SubmitEvent } from 'react';
import { Award, Plus, Star, UserCheck, Users } from 'lucide-react';
import {
  REVIEW_CYCLE_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  REVIEW_TYPES,
  type MemberDetailDto,
  type Review360SummaryDto,
  type ReviewCycleDto,
  type ReviewDto,
} from '../../shared';
import { useSubmitReviewMutation, useUpdateReviewCycleMutation } from '../../hooks/use-hr-suite';
import { formatUserName } from '../../utils/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  Skeleton,
} from '@/components/ui';
import { getReviewCycleBadgeVariant } from './hr-suite-utils';
import { AssignReviewersModal, CreateReviewCycleModal } from './review-modals';

export interface ReviewsPanelProps {
  cycles: ReviewCycleDto[];
  isCyclesLoading: boolean;
  selectedCycleId: string | null;
  onSelectCycle: (cycleId: string) => void;
  myAssignedReviews: ReviewDto[];
  summary360: Review360SummaryDto | undefined;
  isSummaryLoading: boolean;
  summaryRevieweeId: string;
  onSelectSummaryReviewee: (memberId: string) => void;
  members: MemberDetailDto[];
  canManageHr: boolean;
  canViewTeamOrAll: boolean;
}

export function ReviewsPanel({
  cycles,
  isCyclesLoading,
  selectedCycleId,
  onSelectCycle,
  myAssignedReviews,
  summary360,
  isSummaryLoading,
  summaryRevieweeId,
  onSelectSummaryReviewee,
  members,
  canManageHr,
  canViewTeamOrAll,
}: ReviewsPanelProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const updateCycle = useUpdateReviewCycleMutation();
  const submitReview = useSubmitReviewMutation();

  const selectedCycle = cycles.find((c) => c.id === selectedCycleId) ?? null;

  const openFeedbackForm = (review: ReviewDto) => {
    setActiveReviewId(review.id);
    setRating(review.rating ?? 5);
    setStrengths(review.strengths ?? '');
    setImprovements(review.improvements ?? '');
    setSummaryText(review.summary ?? '');
    setSubmitError(null);
  };

  const handleSubmitReview = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!activeReviewId) {
      return;
    }
    setSubmitError(null);
    try {
      await submitReview.mutateAsync({
        id: activeReviewId,
        data: {
          rating,
          strengths: strengths.trim(),
          improvements: improvements.trim(),
          summary: summaryText.trim() ? summaryText.trim() : null,
        },
      });
      setActiveReviewId(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit review');
    }
  };

  if (isCyclesLoading && cycles.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-accent" />
            <CardTitle className="text-sm">Review Cycles</CardTitle>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cycles.length > 0 ? (
              <Select
                selectSize="sm"
                className="w-56"
                aria-label="Select review cycle"
                value={selectedCycleId ?? ''}
                onChange={(event) => {
                  onSelectCycle(event.target.value);
                }}
              >
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
              </Select>
            ) : null}

            {canManageHr &&
            selectedCycle &&
            selectedCycle.status !== REVIEW_CYCLE_STATUSES.CLOSED ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAssignOpen(true);
                }}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Assign Reviewers</span>
              </Button>
            ) : null}

            {canManageHr && selectedCycle?.status === REVIEW_CYCLE_STATUSES.DRAFT ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  updateCycle.mutate({
                    id: selectedCycle.id,
                    data: { status: REVIEW_CYCLE_STATUSES.ACTIVE },
                  });
                }}
              >
                Activate Cycle
              </Button>
            ) : null}

            {canManageHr && selectedCycle?.status === REVIEW_CYCLE_STATUSES.ACTIVE ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  updateCycle.mutate({
                    id: selectedCycle.id,
                    data: { status: REVIEW_CYCLE_STATUSES.CLOSED },
                  });
                }}
              >
                Close Cycle
              </Button>
            ) : null}

            {canManageHr ? (
              <Button
                size="sm"
                onClick={() => {
                  setCreateOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Cycle</span>
              </Button>
            ) : null}
          </div>
        </CardHeader>

        {selectedCycle ? (
          <CardContent className="flex flex-wrap items-center gap-4 text-xs text-text-secondary">
            <Badge variant={getReviewCycleBadgeVariant(selectedCycle.status)}>
              {selectedCycle.status}
            </Badge>
            <span>
              Window: {selectedCycle.startDate} to {selectedCycle.endDate}
            </span>
            <span>
              Progress: {selectedCycle.submittedReviews} / {selectedCycle.totalReviews} submitted
            </span>
            {selectedCycle.description ? (
              <span className="text-text-muted">{selectedCycle.description}</span>
            ) : null}
          </CardContent>
        ) : (
          <CardContent className="py-6 text-center text-xs text-text-muted">
            No performance review cycles created yet.
          </CardContent>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserCheck className="h-4 w-4 text-accent" />
              <span>Reviews Assigned To Me ({myAssignedReviews.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {myAssignedReviews.length === 0 ? (
              <p className="py-6 text-center text-xs text-text-muted">
                No feedback forms assigned to you for this selection.
              </p>
            ) : (
              myAssignedReviews.map((review) => {
                const isOpen = activeReviewId === review.id;
                const isSubmitted = review.status === REVIEW_SUBMISSION_STATUSES.SUBMITTED;
                return (
                  <div
                    key={review.id}
                    className="space-y-3 rounded-md border border-border bg-bg-tertiary p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-text-primary">
                          Reviewee: {review.reviewee.name}
                        </div>
                        <div className="text-[11px] text-text-muted">
                          {review.cycleName} • Type: {review.reviewType}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={isSubmitted ? 'success' : 'warning'}>{review.status}</Badge>
                        {!isOpen ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              openFeedbackForm(review);
                            }}
                          >
                            {isSubmitted ? 'Edit Review' : 'Write Review'}
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {isOpen ? (
                      <form
                        onSubmit={(event) => {
                          void handleSubmitReview(event);
                        }}
                        className="space-y-3 border-t border-border pt-3"
                      >
                        <div>
                          <span className="mb-1 block text-xs font-medium text-text-secondary">
                            Overall Rating
                          </span>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((value) => (
                              <button
                                key={value}
                                type="button"
                                aria-label={`Rate ${value} out of 5`}
                                onClick={() => {
                                  setRating(value);
                                }}
                                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium ${
                                  rating === value
                                    ? 'border-accent bg-accent-muted text-text-primary'
                                    : 'border-border bg-bg-secondary text-text-secondary'
                                }`}
                              >
                                <Star className="h-3 w-3" />
                                <span>{value}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-text-secondary">
                            Strengths
                          </label>
                          <textarea
                            rows={2}
                            value={strengths}
                            onChange={(event) => {
                              setStrengths(event.target.value);
                            }}
                            required
                            className="w-full rounded-md border border-border bg-bg-secondary px-2.5 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-text-secondary">
                            Areas for Growth
                          </label>
                          <textarea
                            rows={2}
                            value={improvements}
                            onChange={(event) => {
                              setImprovements(event.target.value);
                            }}
                            required
                            className="w-full rounded-md border border-border bg-bg-secondary px-2.5 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-text-secondary">
                            Additional Summary (optional)
                          </label>
                          <textarea
                            rows={2}
                            value={summaryText}
                            onChange={(event) => {
                              setSummaryText(event.target.value);
                            }}
                            className="w-full rounded-md border border-border bg-bg-secondary px-2.5 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none"
                          />
                        </div>

                        {submitError ? (
                          <p className="text-xs text-danger" role="alert">
                            {submitError}
                          </p>
                        ) : null}

                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setActiveReviewId(null);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" size="sm" disabled={submitReview.isPending}>
                            {submitReview.isPending ? 'Submitting...' : 'Submit Feedback'}
                          </Button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm">360° Feedback View</CardTitle>
            {canViewTeamOrAll && members.length > 0 ? (
              <Select
                selectSize="sm"
                className="w-48"
                aria-label="Filter 360 summary by employee"
                value={summaryRevieweeId}
                onChange={(event) => {
                  onSelectSummaryReviewee(event.target.value);
                }}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatUserName(m.user)}
                  </option>
                ))}
              </Select>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedCycleId ? (
              <p className="py-6 text-center text-xs text-text-muted">
                Select a cycle to view 360 feedback scores.
              </p>
            ) : isSummaryLoading ? (
              <Skeleton className="h-36 w-full" />
            ) : !summary360 ? (
              <p className="py-6 text-center text-xs text-text-muted">No 360 data available yet.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-md border border-border bg-bg-tertiary p-2.5 text-center">
                    <div className="text-[11px] text-text-muted">Overall Avg</div>
                    <div className="mt-0.5 text-lg font-bold text-text-primary">
                      {summary360.overallAverageRating ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-md border border-border bg-bg-tertiary p-2.5 text-center">
                    <div className="text-[11px] text-text-muted">Self</div>
                    <div className="mt-0.5 text-lg font-bold text-text-primary">
                      {summary360.selfRating ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-md border border-border bg-bg-tertiary p-2.5 text-center">
                    <div className="text-[11px] text-text-muted">Manager Avg</div>
                    <div className="mt-0.5 text-lg font-bold text-text-primary">
                      {summary360.managerAverageRating ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-md border border-border bg-bg-tertiary p-2.5 text-center">
                    <div className="text-[11px] text-text-muted">
                      Peer Avg ({summary360.peerCount})
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-accent">
                      {summary360.peerAverageRating ?? '—'}
                    </div>
                  </div>
                </div>

                {summary360.reviews.length === 0 ? (
                  <p className="py-4 text-center text-xs text-text-muted">
                    No submitted reviews for {summary360.reviewee.name} in this cycle yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {summary360.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="space-y-1.5 rounded-md border border-border bg-bg-tertiary p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-text-primary">
                            {rev.reviewType === REVIEW_TYPES.PEER
                              ? 'Anonymous Peer Feedback'
                              : `${rev.reviewType.toUpperCase()} — ${rev.reviewer?.name ?? 'Reviewer'}`}
                          </span>
                          <Badge variant="info">{rev.rating ?? 0} / 5</Badge>
                        </div>
                        {rev.strengths ? (
                          <p className="text-text-secondary">
                            <strong className="text-text-primary">Strengths:</strong>{' '}
                            {rev.strengths}
                          </p>
                        ) : null}
                        {rev.improvements ? (
                          <p className="text-text-secondary">
                            <strong className="text-text-primary">Growth:</strong>{' '}
                            {rev.improvements}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <CreateReviewCycleModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
        }}
        onCreated={(id) => {
          onSelectCycle(id);
        }}
      />

      {selectedCycle ? (
        <AssignReviewersModal
          open={assignOpen}
          onClose={() => {
            setAssignOpen(false);
          }}
          cycleId={selectedCycle.id}
          members={members}
        />
      ) : null}
    </div>
  );
}
