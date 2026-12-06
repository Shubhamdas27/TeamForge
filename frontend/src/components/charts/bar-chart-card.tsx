'use client';

import { Bar, type BarProps } from '@/components/charts/primitives/bar';
import { BarChart as BklitBarChart } from '@/components/charts/primitives/bar-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { cn } from '@/utils';

export type ChartHeightPreset = 'xs' | 'sm' | 'md' | 'lg';

const HEIGHT_CLASS_MAP: Record<ChartHeightPreset, string> = {
  xs: 'h-16',
  sm: 'h-48',
  md: 'h-60',
  lg: 'h-[300px]',
};

export interface BarChartSeries {
  /** Key in data to use for bar values */
  dataKey: string;
  /** Series label shown in tooltips */
  label?: string;
  /** Fill color — defaults to the design primary token */
  color?: string;
}

export interface BarChartProps {
  /** Data array - each item should have a categorical x key and numeric values */
  data: Record<string, unknown>[];
  /** Key in data for the categorical axis. Default: "name" */
  xDataKey?: string;
  /** Semantic height preset for responsive Tailwind layout */
  heightPreset?: ChartHeightPreset;
  /** Optional custom Tailwind height class override */
  heightClassName?: string;
  /** Widget title rendered in the card header */
  title?: string;
  /** Series to render, one <Bar> per entry */
  series?: BarChartSeries[];
  /** 'ready' renders the chart, 'loading' shows a placeholder */
  status?: 'ready' | 'loading';
  /** Bar orientation */
  orientation?: 'vertical' | 'horizontal';
  /** Additional container classes */
  className?: string;
}

const DEFAULT_SERIES_COLOR = 'var(--primary)';

export function BarChartCard({
  data,
  xDataKey = 'name',
  heightPreset = 'lg',
  heightClassName,
  title,
  series = [{ dataKey: 'value' }],
  status = 'ready',
  orientation = 'vertical',
  className,
}: BarChartProps) {
  return (
    <Card className={cn('w-full', className)}>
      {title ? (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className="p-0">
        <div className={cn('relative w-full', heightClassName ?? HEIGHT_CLASS_MAP[heightPreset])}>
          {status === 'loading' ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-on-surface-muted">
              Loading chart…
            </div>
          ) : null}
          <BklitBarChart
            data={data}
            xDataKey={xDataKey}
            status={status}
            orientation={orientation}
            className="absolute inset-0 h-full w-full"
          >
            {series.map((s) => (
              <Bar
                key={s.dataKey}
                dataKey={s.dataKey}
                fill={s.color ?? DEFAULT_SERIES_COLOR}
              />
            ))}
          </BklitBarChart>
        </div>
      </CardContent>
    </Card>
  );
}

export type { BarProps };
