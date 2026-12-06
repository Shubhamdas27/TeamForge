'use client';

import { Area, type AreaProps } from '@/components/charts/primitives/area';
import { AreaChart as BklitAreaChart } from '@/components/charts/primitives/area-chart';
import { ShimmeringText } from '@/components/motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { cn } from '@/utils';
import type { ChartHeightPreset } from './bar-chart-card';

const HEIGHT_CLASS_MAP: Record<ChartHeightPreset, string> = {
  xs: 'h-16',
  sm: 'h-48',
  md: 'h-60',
  lg: 'h-[300px]',
};

export interface AreaChartSeries {
  /** Key in data to use for y values */
  dataKey: string;
  /** Series label shown in tooltips */
  label?: string;
  /** Stroke/fill color — defaults to the design primary token */
  color?: string;
}

export interface AreaChartProps {
  /** Data array - each item should have a date field and numeric values */
  data: Record<string, unknown>[];
  /** Key in data for the x-axis (date). Default: "date" */
  xDataKey?: string;
  /** Semantic height preset for responsive Tailwind layout */
  heightPreset?: ChartHeightPreset;
  /** Optional custom Tailwind height class override */
  heightClassName?: string;
  /** Widget title rendered in the card header */
  title?: string;
  /** Series to render, one <Area> per entry */
  series?: AreaChartSeries[];
  /** 'ready' renders the chart, 'loading' shows the shimmering text */
  status?: 'ready' | 'loading';
  /** Centered shimmer label while loading */
  loadingLabel?: string;
  /** Additional container classes */
  className?: string;
}

const DEFAULT_SERIES_COLOR = 'var(--primary)';

export function AreaChartCard({
  data,
  xDataKey = 'date',
  heightPreset = 'lg',
  heightClassName,
  title,
  series = [{ dataKey: 'value' }],
  status = 'ready',
  loadingLabel,
  className,
}: AreaChartProps) {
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
            <ShimmeringText
              text={loadingLabel ?? title ?? 'Loading chart'}
              className="pointer-events-none absolute inset-0 flex select-none items-center justify-center"
            />
          ) : null}
          <BklitAreaChart
            data={data}
            xDataKey={xDataKey}
            status={status}
            loadingLabel={loadingLabel}
            className="absolute inset-0 h-full w-full"
          >
            {series.map((s) => (
              <Area
                key={s.dataKey}
                dataKey={s.dataKey}
                stroke={s.color ?? DEFAULT_SERIES_COLOR}
                fill={s.color ?? DEFAULT_SERIES_COLOR}
                showLine
                showMarkers={false}
              />
            ))}
          </BklitAreaChart>
        </div>
      </CardContent>
    </Card>
  );
}

export type { AreaProps };
