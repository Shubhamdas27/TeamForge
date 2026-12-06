import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEAD_SOURCES, LEAD_STAGE_COLORS, type LeadDto, type PipelineStageDto } from '../../shared';
import { KanbanBoard } from './kanban-board';

afterEach(() => {
  cleanup();
});

describe('KanbanBoard', () => {
  const stages: PipelineStageDto[] = [
    {
      id: 'st-1',
      workspaceId: 'ws-1',
      name: 'New',
      slug: 'new',
      color: LEAD_STAGE_COLORS.INDIGO,
      position: 0,
      isDefault: true,
      isWon: false,
      isLost: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'st-2',
      workspaceId: 'ws-1',
      name: 'Qualified',
      slug: 'qualified',
      color: LEAD_STAGE_COLORS.AMBER,
      position: 1,
      isDefault: false,
      isWon: false,
      isLost: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const leads: LeadDto[] = [
    {
      id: 'lead-1',
      workspaceId: 'ws-1',
      name: 'Jane Prospect',
      email: 'jane@acme.com',
      phone: null,
      company: 'Acme Corp',
      title: 'CTO',
      source: LEAD_SOURCES.REFERRAL,
      estimatedValue: 12000,
      currency: 'USD',
      stageId: 'st-1',
      stageName: 'New',
      stageColor: LEAD_STAGE_COLORS.INDIGO,
      position: 0,
      assigneeId: 'm-1',
      assignee: {
        memberId: 'm-1',
        userId: 'u-1',
        name: 'Sam Rep',
        email: 'sam@example.com',
        avatarUrl: null,
      },
      score: 65,
      manualScoreOverride: null,
      customFields: {},
      notes: null,
      stageEnteredAt: '2026-12-01T00:00:00.000Z',
      wonAt: null,
      lostAt: null,
      lostReason: null,
      createdById: 'm-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  it('renders stage columns, lead cards, stage transition selector, and Add Lead triggers', () => {
    const onSelectLead = vi.fn();
    const onMoveStage = vi.fn();
    const onAddLead = vi.fn();

    render(
      <KanbanBoard
        stages={stages}
        leads={leads}
        isLoading={false}
        canWrite={true}
        onSelectLead={onSelectLead}
        onMoveStage={onMoveStage}
        onAddLead={onAddLead}
      />,
    );

    expect(screen.getByText('Jane Prospect')).toBeInTheDocument();
    expect(screen.getByText('Acme Corp')).toBeInTheDocument();
    expect(screen.getByText('65 pts')).toBeInTheDocument();
    expect(screen.getAllByText('$12,000')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Open lead Jane Prospect' }));
    expect(onSelectLead).toHaveBeenCalledWith('lead-1');

    fireEvent.change(screen.getByLabelText('Move Jane Prospect to stage'), {
      target: { value: 'st-2' },
    });
    expect(onMoveStage).toHaveBeenCalledWith('lead-1', 'st-2');

    const addButtons = screen.getAllByRole('button', { name: /Add Lead/i });
    expect(addButtons).toHaveLength(2);
    fireEvent.click(addButtons[0] as HTMLButtonElement);
    expect(onAddLead).toHaveBeenCalledWith('st-1');
  });
});
