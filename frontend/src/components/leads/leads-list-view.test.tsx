import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEAD_SORT_FIELDS, LEAD_SOURCES, LEAD_STAGE_COLORS, type LeadDto } from '../../shared';
import { LeadsListView } from './leads-list-view';

afterEach(() => {
  cleanup();
});

describe('LeadsListView', () => {
  const sampleLead: LeadDto = {
    id: 'lead-1',
    workspaceId: 'ws-1',
    name: 'Alex Lead',
    email: 'alex@beta.io',
    phone: null,
    company: 'Beta Labs',
    title: null,
    source: LEAD_SOURCES.WEBSITE,
    estimatedValue: 7500,
    currency: 'USD',
    stageId: 'st-1',
    stageName: 'Qualified',
    stageColor: LEAD_STAGE_COLORS.AMBER,
    position: 0,
    assigneeId: null,
    assignee: null,
    score: 55,
    manualScoreOverride: null,
    customFields: {},
    notes: null,
    stageEnteredAt: '2026-12-01T00:00:00.000Z',
    wonAt: null,
    lostAt: null,
    lostReason: null,
    createdById: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  };

  it('renders sortable columns, paginated metadata, and triggers sort and page callbacks', () => {
    const onSort = vi.fn();
    const onPageChange = vi.fn();
    const onSelectLead = vi.fn();

    render(
      <LeadsListView
        leads={[sampleLead]}
        meta={{ total: 25, page: 1, limit: 20, totalPages: 2 }}
        isLoading={false}
        sortBy={LEAD_SORT_FIELDS.UPDATED_AT}
        sortOrder="desc"
        onSort={onSort}
        onPageChange={onPageChange}
        onSelectLead={onSelectLead}
      />,
    );

    expect(screen.getByText('Alex Lead')).toBeInTheDocument();
    expect(screen.getByText('$7,500')).toBeInTheDocument();
    expect(
      screen.getByText('Showing page 1 of 2 (25 total leads) • Sorted by Updated (desc)'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Score/i }));
    expect(onSort).toHaveBeenCalledWith(LEAD_SORT_FIELDS.SCORE);

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByText('Alex Lead'));
    expect(onSelectLead).toHaveBeenCalledWith('lead-1');
  });
});
