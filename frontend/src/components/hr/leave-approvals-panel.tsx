import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { LEAVE_REQUEST_STATUSES, type LeaveRequestDto } from '../../shared';
import { useApproveLeaveRequestMutation, useRejectLeaveRequestMutation } from '../../hooks/use-hr';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from '@/components/ui';
import { formatLeaveDaysLabel, getLeaveStatusBadgeVariant } from './hr-utils';

export interface LeaveApprovalsPanelProps {
  requests: LeaveRequestDto[];
  isLoading: boolean;
  currentMemberId: string | null;
  canApprove: boolean;
  canManageHr: boolean;
}

export function LeaveApprovalsPanel({
  requests,
  isLoading,
  currentMemberId,
  canApprove,
  canManageHr,
}: LeaveApprovalsPanelProps) {
  const [commentsById, setCommentsById] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const approveMutation = useApproveLeaveRequestMutation();
  const rejectMutation = useRejectLeaveRequestMutation();

  const handleDecision = async (requestId: string, decision: 'approve' | 'reject') => {
    setActionError(null);
    const comment = commentsById[requestId]?.trim();
    try {
      if (decision === 'approve') {
        await approveMutation.mutateAsync({
          id: requestId,
          ...(comment ? { comment } : {}),
        });
      } else {
        await rejectMutation.mutateAsync({
          id: requestId,
          ...(comment ? { comment } : {}),
        });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to process review decision');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {actionError ? (
        <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
          {actionError}
        </p>
      ) : null}

      {requests.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-text-muted">
            No team leave requests found.
          </CardContent>
        </Card>
      ) : (
        requests.map((req) => {
          const isPending = req.status === LEAVE_REQUEST_STATUSES.PENDING;
          const isSelf = currentMemberId !== null && req.memberId === currentMemberId;
          const canReviewThis = canApprove && isPending && (!isSelf || canManageHr);

          return (
            <Card key={req.id}>
              <CardHeader className="mb-2 flex-row flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name={req.member.name} src={req.member.avatarUrl} size="sm" />
                  <div>
                    <CardTitle className="text-sm">{req.member.name}</CardTitle>
                    <p className="text-xs text-text-muted">{req.member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default">{req.leaveType.name}</Badge>
                  <Badge variant={getLeaveStatusBadgeVariant(req.status)}>{req.status}</Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-text-primary">
                    {req.startDate === req.endDate
                      ? req.startDate
                      : `${req.startDate} to ${req.endDate}`}
                  </span>
                  <span className="text-text-secondary">
                    Duration: {formatLeaveDaysLabel(req.days)}
                    {req.isHalfDay ? ' (Half day)' : ''}
                  </span>
                </div>

                <p className="rounded-md bg-bg-tertiary px-3 py-2 text-xs text-text-secondary">
                  {req.reason}
                </p>

                {req.reviewComment ? (
                  <p className="text-xs text-text-muted">
                    Reviewer note ({req.approver?.name ?? 'Manager'}): {req.reviewComment}
                  </p>
                ) : null}

                {canReviewThis ? (
                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                    <Input
                      inputSize="sm"
                      placeholder="Optional approval / rejection comment..."
                      value={commentsById[req.id] ?? ''}
                      onChange={(event) => {
                        setCommentsById((prev) => ({
                          ...prev,
                          [req.id]: event.target.value,
                        }));
                      }}
                    />
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        onClick={() => {
                          void handleDecision(req.id, 'approve');
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        onClick={() => {
                          void handleDecision(req.id, 'reject');
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
