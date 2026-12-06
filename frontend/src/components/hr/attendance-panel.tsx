import { useState } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import type { AttendanceSummaryDto } from '../../shared';
import { useClockInMutation, useClockOutMutation } from '../../hooks/use-hr';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from '@/components/ui';
import { formatMinutesToHours, formatTimeShort, getAttendanceStatusBadgeVariant } from './hr-utils';

export interface AttendancePanelProps {
  summary: AttendanceSummaryDto | undefined;
  isLoading: boolean;
  canViewTeamOrAll: boolean;
  scope: 'self' | 'team' | 'all';
  canViewAll: boolean;
  onScopeChange: (scope: 'self' | 'team' | 'all') => void;
}

export function AttendancePanel({
  summary,
  isLoading,
  canViewTeamOrAll,
  scope,
  canViewAll,
  onScopeChange,
}: AttendancePanelProps) {
  const [notes, setNotes] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const clockIn = useClockInMutation();
  const clockOut = useClockOutMutation();

  const today = summary?.today ?? null;
  const isClockedInOnly = Boolean(today && !today.clockOut);
  const isCompletedToday = Boolean(today && today.clockOut);

  const handleClockIn = async () => {
    setActionError(null);
    try {
      await clockIn.mutateAsync(notes.trim() ? { notes: notes.trim() } : {});
      setNotes('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Clock-in failed');
    }
  };

  const handleClockOut = async () => {
    setActionError(null);
    try {
      await clockOut.mutateAsync(notes.trim() ? { notes: notes.trim() } : {});
      setNotes('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Clock-out failed');
    }
  };

  if (isLoading && !summary) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader className="mb-2 flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-accent" />
              <span>Today&apos;s Shift</span>
            </CardTitle>
            {today ? (
              <Badge variant={getAttendanceStatusBadgeVariant(today.status)}>{today.status}</Badge>
            ) : (
              <Badge variant="default">Not clocked in</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {today ? (
              <div className="space-y-1 text-xs text-text-secondary">
                <div>
                  Clocked in:{' '}
                  <strong className="text-text-primary">{formatTimeShort(today.clockIn)}</strong>
                </div>
                {today.clockOut ? (
                  <div>
                    Clocked out:{' '}
                    <strong className="text-text-primary">{formatTimeShort(today.clockOut)}</strong>{' '}
                    ({formatMinutesToHours(today.totalMinutes)})
                  </div>
                ) : (
                  <div className="text-success">Session currently active</div>
                )}
              </div>
            ) : (
              <p className="text-xs text-text-muted">Record your check-in when you start work.</p>
            )}

            {!isCompletedToday ? (
              <>
                <Input
                  inputSize="sm"
                  value={notes}
                  onChange={(event) => {
                    setNotes(event.target.value);
                  }}
                  placeholder="Optional check-in/out note..."
                  aria-label="Attendance note"
                />
                {!isClockedInOnly ? (
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={clockIn.isPending}
                    onClick={() => {
                      void handleClockIn();
                    }}
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{clockIn.isPending ? 'Clocking in...' : 'Clock In'}</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    disabled={clockOut.isPending}
                    onClick={() => {
                      void handleClockOut();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{clockOut.isPending ? 'Clocking out...' : 'Clock Out'}</span>
                  </Button>
                )}
              </>
            ) : null}

            {actionError ? (
              <p className="text-xs text-danger" role="alert">
                {actionError}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">This Week Hours</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-text-primary">
              {formatMinutesToHours(summary?.weeklyMinutes ?? 0)}
            </div>
            <p className="mt-1 text-xs text-text-muted">Monday through Sunday tracked hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">This Month Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-text-primary">
              {formatMinutesToHours(summary?.monthlyMinutes ?? 0)}
            </div>
            <p className="mt-1 text-xs text-text-muted">
              {summary?.daysPresent ?? 0} day(s) logged this month
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm">Daily Attendance Log</CardTitle>
          {canViewTeamOrAll ? (
            <div className="flex gap-1.5">
              <Button
                variant={scope === 'self' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  onScopeChange('self');
                }}
              >
                My Log
              </Button>
              <Button
                variant={scope === 'team' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  onScopeChange('team');
                }}
              >
                Team
              </Button>
              {canViewAll ? (
                <Button
                  variant={scope === 'all' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    onScopeChange('all');
                  }}
                >
                  All Members
                </Button>
              ) : null}
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          {(summary?.records.length ?? 0) === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">
              No attendance records logged in the last 30 days.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-muted">
                    <th className="py-2 pr-4 font-medium">Date</th>
                    {scope !== 'self' ? <th className="py-2 pr-4 font-medium">Member</th> : null}
                    <th className="py-2 pr-4 font-medium">Clock In</th>
                    <th className="py-2 pr-4 font-medium">Clock Out</th>
                    <th className="py-2 pr-4 font-medium">Duration</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {(summary?.records ?? []).map((rec) => (
                    <tr key={rec.id} className="hover:bg-bg-tertiary/40">
                      <td className="py-2.5 pr-4 font-medium text-text-primary">{rec.date}</td>
                      {scope !== 'self' ? (
                        <td className="py-2.5 pr-4 text-text-secondary">{rec.member.name}</td>
                      ) : null}
                      <td className="py-2.5 pr-4 text-text-secondary">
                        {formatTimeShort(rec.clockIn)}
                      </td>
                      <td className="py-2.5 pr-4 text-text-secondary">
                        {rec.clockOut ? formatTimeShort(rec.clockOut) : 'In progress'}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-text-primary">
                        {rec.clockOut ? formatMinutesToHours(rec.totalMinutes) : '—'}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={getAttendanceStatusBadgeVariant(rec.status)}>
                          {rec.status}
                        </Badge>
                      </td>
                      <td className="max-w-xs truncate py-2.5 text-text-muted">
                        {rec.notes ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
