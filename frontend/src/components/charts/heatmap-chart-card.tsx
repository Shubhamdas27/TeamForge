'use client';

import {
  HeatmapCells,
  HeatmapChart as BklitHeatmapChart,
  type HeatmapColumn,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from '@/components/charts/primitives/heatmap';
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

export interface HeatmapChartProps {
  /** Column data — one entry per week (or category) with row bins inside */
  data: HeatmapColumn[];
  /** Semantic height preset for responsive Tailwind layout */
  heightPreset?: ChartHeightPreset;
  /** Optional custom Tailwind height class override */
  heightClassName?: string;
  /** Widget title rendered in the card header */
  title?: string;
  /** 'fluid' sizes square cells to width; 'fill' expands cells to the parent */
  layout?: 'fluid' | 'fill';
  /** 'ready' renders the chart, 'loading' shows the shimmering text */
  status?: 'ready' | 'loading';
  /** Centered shimmer label while loading */
  loadingLabel?: string;
  /** Additional container classes */
  className?: string;
}

export function HeatmapChartCard({
  data,
  heightPreset = 'lg',
  heightClassName,
  title,
  layout = 'fluid',
  status = 'ready',
  loadingLabel,
  className,
}: HeatmapChartProps) {
  return (
    <Card className={cn('w-full', className)}>
      {title ? (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className="p-0">
        <div
          className={cn(
            'relative w-full',
            heightClassName ?? HEIGHT_CLASS_MAP[heightPreset],
            status === 'loading' ? 'overflow-hidden' : undefined,
          )}
        >
          {status === 'loading' ? (
            <ShimmeringText
              text={loadingLabel ?? title ?? 'Loading heatmap'}
              className="pointer-events-none absolute inset-0 flex select-none items-center justify-center"
            />
          ) : null}
          <BklitHeatmapChart
            data={data}
            layout={layout}
            status={status}
            loadingLabel={loadingLabel}
            className="h-full w-full"
          >
            <HeatmapCells />
            <HeatmapXAxis />
            <HeatmapYAxis />
            <HeatmapTooltip />
          </BklitHeatmapChart>
        </div>
      </CardContent>
    </Card>
  );
}
