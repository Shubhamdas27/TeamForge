import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  toChartRecords,
} from '@/components/charts';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { type DashboardRevenueMetricsDto, type DashboardTaskCompletionDto } from '../../shared';
import { formatCompactCurrency } from './dashboard-utils';

export interface RevenueMetricsCardProps {
  data: DashboardRevenueMetricsDto | null;
}

export function RevenueMetricsCard({ data }: RevenueMetricsCardProps) {
  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
            Revenue &amp; Deal Value
          </CardTitle>
          <CardDescription className="text-xs">Closed-won deals vs active open pipeline</CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2.5 text-[11px] text-on-surface-muted sm:flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-success" />
              Won
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Pipeline
            </span>
          </div>
          <Link
            to="/leads/analytics"
            className="whitespace-nowrap text-xs font-medium text-primary hover:underline"
          >
            Full Analytics &rarr;
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!data ? (
          <p className="py-8 text-center text-xs text-text-muted">
            Revenue analytics require Leads permissions.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 divide-x divide-outline border-y border-outline py-2.5 text-center">
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Won Value</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-success tabular-nums">
                  {formatCompactCurrency(data.wonDealValue)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Open Pipeline</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {formatCompactCurrency(data.openPipelineValue)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Avg Deal</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-primary tabular-nums">
                  {formatCompactCurrency(data.averageDealValue)}
                </p>
              </div>
            </div>

            {data.monthlySeries.length === 0 ? (
              <p className="py-10 text-center text-xs text-text-muted">
                No deal revenue recorded in this period.
              </p>
            ) : (
              <div className="h-56 w-full" aria-label="Revenue monthly bar chart">
                <BarChart
                  data={toChartRecords(data.monthlySeries)}
                  xDataKey="period"
                  barWidth={16}
                  barGap={0.38}
                  margin={{ top: 16, right: 12, bottom: 32, left: 12 }}
                  className="h-full w-full"
                >
                  <Grid horizontal />
                  <Bar dataKey="wonValue" fill="var(--success)" lineCap={4} />
                  <Bar dataKey="pipelineValue" fill="var(--primary)" lineCap={4} />
                  <BarXAxis />
                  <ChartTooltip showDatePill={false} />
                </BarChart>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export interface TaskCompletionCardProps {
  data: DashboardTaskCompletionDto | null;
}

export function TaskCompletionCard({ data }: TaskCompletionCardProps) {
  const pieSlices: PieData[] = data
    ? [
        { label: 'Completed', value: data.completedTasks, color: 'var(--success)' },
        {
          label: 'Pending',
          value: Math.max(0, data.totalTasks - data.completedTasks),
          color: 'var(--neutral-200)',
        },
      ].filter((slice) => slice.value > 0)
    : [];

  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
            Task Completion Rates
          </CardTitle>
          <CardDescription className="text-xs">
            Onboarding checklist items &amp; review submissions
          </CardDescription>
        </div>
        {data ? <Badge variant="success">{data.completionRate}% done</Badge> : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {!data ? (
          <p className="py-8 text-center text-xs text-text-muted">No task completion data.</p>
        ) : (
          <>
            {pieSlices.length === 0 ? (
              <p className="py-10 text-center text-xs text-text-muted">
                No onboarding checklists or review tasks assigned yet.
              </p>
            ) : (
              <div className="h-44 w-full" aria-label="Task completion pie chart">
                <PieChart
                  data={pieSlices}
                  innerRadius={44}
                  padAngle={0.03}
                  cornerRadius={4}
                  className="h-full w-full"
                >
                  {pieSlices.map((slice, index) => (
                    <PieSlice key={slice.label} index={index} color={slice.color} />
                  ))}
                  <PieCenter defaultLabel="Completion" />
                </PieChart>
              </div>
            )}

            <div className="divide-y divide-outline border-t border-outline text-xs">
              {data.breakdown.map((row) => (
                <div
                  key={row.category}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-medium text-text-primary">{row.category}</p>
                    <p className="text-[11px] text-on-surface-muted">
                      {row.completed} completed · {row.pending} pending
                    </p>
                  </div>
                  <Badge variant={row.ratePercent >= 80 ? 'success' : 'info'}>
                    {row.ratePercent}%
                  </Badge>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
