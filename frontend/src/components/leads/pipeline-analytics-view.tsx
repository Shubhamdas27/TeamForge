import { BarChart3, Clock, Target, TrendingUp } from 'lucide-react';
import {
  BoardTable,
  BoardTableBody,
  BoardTableCell,
  BoardTableColumn,
  BoardTableHeader,
  BoardTableRow,
} from '@/components/boardui';
import { Bar, BarChart, BarXAxis, ChartTooltip, Grid, toChartRecords } from '@/components/charts';
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { type LeadAnalyticsDto } from '../../shared';
import { cn } from '../../utils/cn';
import { formatDealValue, formatStageDwellHours, getStageColorClasses } from './leads-utils';

export interface PipelineAnalyticsViewProps {
  analytics: LeadAnalyticsDto | undefined;
  isLoading: boolean;
}

export function PipelineAnalyticsView({ analytics, isLoading }: PipelineAnalyticsViewProps) {
  if (isLoading || !analytics) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-1 p-1">
            <div className="text-xs text-on-surface-muted">Total Pipeline Leads</div>
            <div className="text-2xl font-bold text-text-primary">{analytics.totalLeads}</div>
            <div className="text-xs text-text-secondary">
              {analytics.openLeads} open • {analytics.wonLeads} won • {analytics.lostLeads} lost
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-1">
            <div className="text-xs text-on-surface-muted">Total Pipeline Value</div>
            <div className="text-2xl font-bold text-text-primary">
              {formatDealValue(analytics.totalPipelineValue)}
            </div>
            <div className="text-xs text-success">
              Won value: {formatDealValue(analytics.wonValue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-1">
            <div className="flex items-center gap-1.5 text-xs text-on-surface-muted">
              <TrendingUp className="h-3.5 w-3.5 text-success" />
              <span>Win Rate</span>
            </div>
            <div className="text-2xl font-bold text-success">{analytics.winRate}%</div>
            <div className="text-xs text-text-secondary">Won vs closed leads</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-1">
            <div className="flex items-center gap-1.5 text-xs text-on-surface-muted">
              <Target className="h-3.5 w-3.5 text-primary" />
              <span>Average Lead Score</span>
            </div>
            <div className="text-2xl font-bold text-primary">{analytics.avgLeadScore}</div>
            <div className="text-xs text-text-secondary">Rule-based qualification index</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="mb-3 flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BarChart3 className="h-4 w-4 text-primary" />
            <span>Stage Funnel, Conversion &amp; Avg Time in Stage</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {analytics.stages.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              Add pipeline stages and leads to see funnel analytics.
            </p>
          ) : (
            <>
              <div className="h-60 w-full" aria-label="Pipeline stage distribution chart">
                <BarChart
                  data={toChartRecords(analytics.stages)}
                  xDataKey="stageName"
                  margin={{ top: 16, right: 12, bottom: 32, left: 12 }}
                  className="h-full w-full"
                >
                  <Grid horizontal />
                  <Bar dataKey="leadCount" fill="var(--primary)" lineCap="round" />
                  <BarXAxis />
                  <ChartTooltip showDatePill={false} />
                </BarChart>
              </div>

              <BoardTable aria-label="Stage funnel performance table" size="sm">
                <BoardTableHeader>
                  <BoardTableColumn isRowHeader>Stage</BoardTableColumn>
                  <BoardTableColumn>Leads</BoardTableColumn>
                  <BoardTableColumn>Total Value</BoardTableColumn>
                  <BoardTableColumn>Avg Dwell</BoardTableColumn>
                  <BoardTableColumn>Conversion</BoardTableColumn>
                </BoardTableHeader>
                <BoardTableBody>
                  {analytics.stages.map((stage) => {
                    const colors = getStageColorClasses(stage.stageColor);
                    return (
                      <BoardTableRow key={stage.stageId} id={stage.stageId}>
                        <BoardTableCell>
                          <div className="flex items-center gap-2">
                            <span className={cn('h-2.5 w-2.5 rounded-full', colors.dot)} />
                            <span className="font-semibold text-text-primary">
                              {stage.stageName}
                            </span>
                          </div>
                        </BoardTableCell>
                        <BoardTableCell>
                          <Badge variant="default">{stage.leadCount} leads</Badge>
                        </BoardTableCell>
                        <BoardTableCell className="font-medium">
                          {formatDealValue(stage.totalValue)}
                        </BoardTableCell>
                        <BoardTableCell className="text-text-secondary">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-on-surface-muted" />
                            {formatStageDwellHours(stage.avgTimeHours)}
                          </span>
                        </BoardTableCell>
                        <BoardTableCell>
                          <div className="flex items-center gap-2">
                            <progress
                              value={Math.min(100, Math.max(0, stage.conversionRate))}
                              max={100}
                              aria-label={`${stage.stageName} conversion rate`}
                              className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-200 accent-primary"
                            />
                            <span className="font-mono text-xs font-semibold text-text-primary">
                              {stage.conversionRate}%
                            </span>
                          </div>
                        </BoardTableCell>
                      </BoardTableRow>
                    );
                  })}
                </BoardTableBody>
              </BoardTable>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Lead Sources Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.sources.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              No source attribution data yet.
            </p>
          ) : (
            <BoardTable aria-label="Lead sources breakdown table" size="sm">
              <BoardTableHeader>
                <BoardTableColumn isRowHeader>Source</BoardTableColumn>
                <BoardTableColumn>Leads</BoardTableColumn>
                <BoardTableColumn>Won</BoardTableColumn>
                <BoardTableColumn>Total Value</BoardTableColumn>
              </BoardTableHeader>
              <BoardTableBody>
                {analytics.sources.map((row) => (
                  <BoardTableRow key={row.source} id={row.source}>
                    <BoardTableCell className="font-medium capitalize text-text-primary">
                      {row.source.replace('_', ' ')}
                    </BoardTableCell>
                    <BoardTableCell className="text-text-secondary">{row.count}</BoardTableCell>
                    <BoardTableCell className="font-medium text-success">
                      {row.wonCount}
                    </BoardTableCell>
                    <BoardTableCell className="font-medium text-text-primary">
                      {formatDealValue(row.totalValue)}
                    </BoardTableCell>
                  </BoardTableRow>
                ))}
              </BoardTableBody>
            </BoardTable>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
