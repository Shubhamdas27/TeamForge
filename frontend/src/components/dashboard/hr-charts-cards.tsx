import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  toChartTimeSeries,
  XAxis,
} from '@/components/charts';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { type DashboardAttendanceStatsDto, type DashboardLeaveSummaryDto } from '../../shared';
import { formatMinutesLabel } from './dashboard-utils';

const LEAVE_COLORS: Record<string, string> = {
  pending: 'var(--warning)',
  approved: 'var(--success)',
  rejected: 'var(--error)',
  cancelled: 'var(--text-muted)',
};

export interface AttendanceTrendCardProps {
  data: DashboardAttendanceStatsDto | null;
}

export function AttendanceTrendCard({ data }: AttendanceTrendCardProps) {
  const trendData = useMemo(() => (data ? toChartTimeSeries(data.trend) : []), [data]);

  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
            Attendance Trend
          </CardTitle>
          <CardDescription className="text-xs">
            {data
              ? `Snapshot ${data.snapshotDate} · Avg worked ${formatMinutesLabel(data.averageMinutesWorked)}`
              : 'Daily check-ins and attendance rate'}
          </CardDescription>
        </div>
        <Link
          to="/hr/attendance"
          className="whitespace-nowrap text-xs font-medium text-primary hover:underline"
        >
          Attendance Log &rarr;
        </Link>
      </CardHeader>

      <CardContent className="space-y-4">
        {!data ? (
          <p className="py-8 text-center text-xs text-text-muted">
            No attendance records available.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-2 rounded-md border border-outline bg-neutral-50 p-3 text-center">
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Present</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-success tabular-nums">
                  {data.presentCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Late</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-warning tabular-nums">
                  {data.lateCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">On Leave</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-primary tabular-nums">
                  {data.onLeaveCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Absent</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-error tabular-nums">
                  {data.absentCount}
                </p>
              </div>
            </div>

            <div className="h-56 w-full" aria-label="Attendance trend line chart">
              <LineChart
                data={trendData}
                xDataKey="date"
                margin={{ top: 16, right: 12, bottom: 32, left: 12 }}
                className="h-full w-full"
              >
                <Grid horizontal />
                <Line dataKey="present" stroke="var(--success)" showMarkers={false} />
                <Line dataKey="late" stroke="var(--warning)" showMarkers={false} />
                <Line dataKey="absent" stroke="var(--error)" showMarkers={false} />
                <XAxis />
                <ChartTooltip showDatePill={false} />
              </LineChart>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export interface LeaveSummaryPieCardProps {
  data: DashboardLeaveSummaryDto | null;
}

export function LeaveSummaryPieCard({ data }: LeaveSummaryPieCardProps) {
  const pieSlices: PieData[] = data
    ? data.byStatus
        .filter((entry) => entry.count > 0)
        .map((entry) => ({
          label: entry.label,
          value: entry.count,
          color: LEAVE_COLORS[entry.status] ?? 'var(--primary)',
        }))
    : [];

  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
            Leave Summary
          </CardTitle>
          <CardDescription className="text-xs">
            Request statuses &amp; remaining leave days balance
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {data && data.pendingCount > 0 ? (
            <Badge variant="warning">{data.pendingCount} pending</Badge>
          ) : null}
          <Link to="/hr" className="whitespace-nowrap text-xs font-medium text-primary hover:underline">
            HR Portal &rarr;
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!data ? (
          <p className="py-8 text-center text-xs text-text-muted">No leave data available.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-md border border-outline bg-neutral-50 p-3 text-center">
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Upcoming</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {data.approvedUpcomingCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Used Days</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {data.usedDaysTotal}d
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Remaining</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-success tabular-nums">
                  {data.remainingDaysTotal}d
                </p>
              </div>
            </div>

            {pieSlices.length === 0 ? (
              <p className="py-10 text-center text-xs text-text-muted">
                No leave requests recorded in this period.
              </p>
            ) : (
              <div className="h-48 w-full" aria-label="Leave status pie chart">
                <PieChart
                  data={pieSlices}
                  innerRadius={45}
                  padAngle={0.03}
                  cornerRadius={4}
                  className="h-full w-full"
                >
                  {pieSlices.map((slice, index) => (
                    <PieSlice key={slice.label} index={index} color={slice.color} />
                  ))}
                  <PieCenter defaultLabel="Requests" />
                </PieChart>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              {data.byStatus.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between rounded border border-border bg-neutral-50 px-2.5 py-1.5"
                >
                  <span className="text-text-secondary">{item.label}</span>
                  <span className="font-semibold text-text-primary">{item.count}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
