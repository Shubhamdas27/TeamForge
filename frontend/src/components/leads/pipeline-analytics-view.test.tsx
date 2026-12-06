import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LEAD_SOURCES, LEAD_STAGE_COLORS, type LeadAnalyticsDto } from '../../shared';
import { PipelineAnalyticsView } from './pipeline-analytics-view';

afterEach(() => {
  cleanup();
});

describe('PipelineAnalyticsView', () => {
  it('renders KPI summary, Bklit distribution chart, and BoardUI data tables', () => {
    const sampleAnalytics: LeadAnalyticsDto = {
      totalLeads: 18,
      openLeads: 10,
      wonLeads: 6,
      lostLeads: 2,
      totalPipelineValue: 124000,
      wonValue: 54000,
      winRate: 75,
      avgLeadScore: 81,
      stages: [
        {
          stageId: 'stage-1',
          stageName: 'Qualified',
          stageColor: LEAD_STAGE_COLORS.BLUE,
          position: 0,
          isWon: false,
          isLost: false,
          leadCount: 8,
          totalValue: 64000,
          avgTimeHours: 14,
          conversionRate: 80,
        },
      ],
      sources: [
        {
          source: LEAD_SOURCES.WEBSITE,
          count: 10,
          wonCount: 4,
          totalValue: 78000,
        },
      ],
    };

    render(<PipelineAnalyticsView analytics={sampleAnalytics} isLoading={false} />);

    expect(screen.getByText('Total Pipeline Leads')).toBeInTheDocument();
    expect(screen.getByLabelText('Pipeline stage distribution chart')).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Stage funnel performance table' })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Lead sources breakdown table' })).toBeInTheDocument();
    expect(screen.getByText('Qualified')).toBeInTheDocument();
  });
});
