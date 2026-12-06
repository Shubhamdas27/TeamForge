import type { LeaveBalanceDto } from '../../shared';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';

export interface LeaveBalanceCardsProps {
  balances: LeaveBalanceDto[];
  isLoading: boolean;
}

export function LeaveBalanceCards({ balances, isLoading }: LeaveBalanceCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (balances.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-xs text-text-muted">
          No active leave policies configured for this year yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {balances.map((balance) => {
        const total = Math.max(balance.allocated, 1);
        const committed = Math.min(total, balance.used + balance.pending);

        return (
          <Card key={balance.id}>
            <CardHeader className="mb-2 flex-row items-center justify-between">
              <CardTitle className="text-sm">{balance.leaveTypeName}</CardTitle>
              <span className="rounded bg-bg-tertiary px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary">
                {balance.leaveTypeCode}
              </span>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-text-primary">{balance.remaining}</span>
                <span className="text-xs text-text-muted">
                  of {balance.allocated} days remaining
                </span>
              </div>

              <progress
                value={committed}
                max={total}
                aria-label={`${balance.leaveTypeName} usage`}
                className="h-1.5 w-full overflow-hidden rounded-full bg-bg-tertiary accent-accent"
              />

              <div className="flex items-center justify-between text-[11px] text-text-secondary">
                <span>Used: {balance.used}</span>
                <span>Pending: {balance.pending}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
