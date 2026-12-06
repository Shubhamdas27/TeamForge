import { type ReactNode, useMemo } from 'react';
import { Area, AreaChart, ChartTooltip, toChartTimeSeries } from '@/components/charts';
import { Badge, Card, CardContent } from '@/components/ui';
import { type DashboardSparklinePointDto } from '../../shared';
import { cn } from '../../utils/cn';

export type StatCardTone = 'accent' | 'success' | 'warning' | 'info';

const TONE_STROKES: Record<StatCardTone, string> = {
  accent: 'var(--primary)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  info: 'var(--info)',
};

const TONE_ICON_BG: Record<StatCardTone, string> = {
  accent: 'border border-outline bg-neutral-50 text-primary',
  success: 'border border-success/25 bg-success/10 text-success',
  warning: 'border border-warning/25 bg-warning/10 text-warning',
  info: 'border border-primary/25 bg-primary/10 text-primary',
};

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  badgeText?: string;
  badgeVariant?: 'default' | 'info' | 'success' | 'warning' | 'danger';
  icon?: ReactNode;
  tone?: StatCardTone;
  sparkline?: readonly DashboardSparklinePointDto[];
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  badgeText,
  badgeVariant = 'default',
  icon,
  tone = 'accent',
  sparkline = [],
  className,
}: StatCardProps) {
  const strokeColor = TONE_STROKES[tone];
  const chartData = useMemo(() => toChartTimeSeries(sparkline), [sparkline]);

  return (
    <Card className={cn('flex flex-col justify-between bg-surface p-4', className)}>
      <CardContent className="flex flex-col gap-3 p-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-on-surface-muted">{title}</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p className="font-heading text-[24px] font-bold leading-none tracking-[-0.03em] text-secondary tabular-nums xl:text-[26px]">
                {value}
              </p>
              {badgeText ? <Badge variant={badgeVariant}>{badgeText}</Badge> : null}
            </div>
          </div>
          {icon ? (
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                TONE_ICON_BG[tone],
              )}
            >
              {icon}
            </div>
          ) : null}
        </div>

        <p className="text-xs leading-relaxed text-on-surface-muted">{subtitle}</p>

        {chartData.length > 0 ? (
          <div className="h-11 w-full pt-0.5" aria-label={`${title} trend sparkline`}>
            <AreaChart
              data={chartData}
              xDataKey="date"
              margin={{ top: 4, right: 2, bottom: 2, left: 2 }}
              animationDuration={450}
              className="h-full w-full"
            >
              <Area
                dataKey="value"
                stroke={strokeColor}
                fill={strokeColor}
                fillOpacity={0.18}
                gradientToOpacity={0.01}
                showLine
                showMarkers={false}
              />
              <ChartTooltip showDatePill={false} />
            </AreaChart>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
