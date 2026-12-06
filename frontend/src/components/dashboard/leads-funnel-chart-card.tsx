import { Link } from 'react-router-dom';
import { Bar, BarChart, BarXAxis, ChartTooltip, Grid, toChartRecords } from '@/components/charts';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { type DashboardLeadsFunnelDto } from '../../shared';
import { formatCompactCurrency } from './dashboard-utils';

export interface LeadsFunnelChartCardProps {
  data: DashboardLeadsFunnelDto | null;
}

export function LeadsFunnelChartCard({ data }: LeadsFunnelChartCardProps) {
  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
            Leads Pipeline Funnel
          </CardTitle>
          <CardDescription className="text-xs">
            Stage distribution &amp; conversion rate across active leads
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {data ? <Badge variant="info">{data.overallConversionRate}% won</Badge> : null}
          <Link
            to="/leads"
            className="whitespace-nowrap text-xs font-medium text-primary hover:underline"
          >
            Open Pipeline &rarr;
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!data ? (
          <p className="py-8 text-center text-xs text-text-muted">
            Leads analytics require Leads read permissions.
          </p>
        ) : data.stages.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            No pipeline stages configured yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 divide-x divide-outline border-y border-outline py-2.5 text-center">
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Total</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {data.totalLeads}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Open</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {data.openLeads}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-muted">Won / Lost</p>
                <p className="mt-0.5 font-heading text-lg font-bold text-secondary tabular-nums">
                  {data.wonLeads} / {data.lostLeads}
                </p>
              </div>
            </div>

            <div className="h-56 w-full" aria-label="Leads funnel bar chart">
              <BarChart
                data={toChartRecords(data.stages)}
                xDataKey="stageName"
                barWidth={34}
                barGap={0.44}
                margin={{ top: 16, right: 12, bottom: 32, left: 12 }}
                className="h-full w-full"
              >
                <Grid horizontal />
                <Bar dataKey="count" fill="var(--primary)" lineCap={5} />
                <BarXAxis />
                <ChartTooltip showDatePill={false} />
              </BarChart>
            </div>

            <div className="grid gap-1.5 text-xs">
              {data.stages.map((stage) => (
                <div
                  key={stage.stageId}
                  className="flex items-center justify-between rounded px-2 py-1 hover:bg-neutral-50"
                >
                  <span className="truncate font-medium text-text-primary">{stage.stageName}</span>
                  <div className="flex items-center gap-3 text-text-secondary">
                    <span>{formatCompactCurrency(stage.totalValue)}</span>
                    <span className="w-12 text-right font-mono">{stage.conversionPercent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
