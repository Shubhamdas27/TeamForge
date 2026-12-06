'use client';

import { PieCenter } from '@/components/charts/primitives/pie-center';
import { PieChart as BklitPieChart } from '@/components/charts/primitives/pie-chart';
import type { PieData } from '@/components/charts/primitives/pie-context';
import { PieSlice } from '@/components/charts/primitives/pie-slice';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { cn } from '@/utils';
import type { ChartHeightPreset } from './bar-chart-card';

const HEIGHT_CLASS_MAP: Record<ChartHeightPreset, string> = {
  xs: 'h-16',
  sm: 'h-48',
  md: 'h-60',
  lg: 'h-[300px]',
};

export interface PieChartCardProps {
  data: PieData[];
  title?: string;
  heightPreset?: ChartHeightPreset;
  heightClassName?: string;
  innerRadius?: number;
  defaultCenterLabel?: string;
  valueDisplay?: 'value' | 'percent';
  className?: string;
}

export function PieChartCard({
  data,
  title,
  heightPreset = 'sm',
  heightClassName,
  innerRadius = 48,
  defaultCenterLabel = 'Total',
  valueDisplay = 'value',
  className,
}: PieChartCardProps) {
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
            'relative flex w-full items-center justify-center',
            heightClassName ?? HEIGHT_CLASS_MAP[heightPreset],
          )}
        >
          <BklitPieChart
            data={data}
            innerRadius={innerRadius}
            padAngle={0.03}
            cornerRadius={4}
            className="h-full w-full"
          >
            {data.map((slice, index) => (
              <PieSlice key={slice.label} index={index} color={slice.color} />
            ))}
            <PieCenter defaultLabel={defaultCenterLabel} valueDisplay={valueDisplay} />
          </BklitPieChart>
        </div>
      </CardContent>
    </Card>
  );
}
