import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FEEDBACK_CATEGORIES } from '@/shared';

const { mutateFeedbackMock } = vi.hoisted(() => ({
  mutateFeedbackMock: vi.fn(),
}));

vi.mock('@/constants', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    isClerkConfigured: () => true,
  };
});

vi.mock('@/hooks', () => ({
  useSubmitFeedbackMutation: () => ({
    isPending: false,
    mutateAsync: mutateFeedbackMock,
  }),
}));

import { FeedbackModal } from './feedback-modal';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('FeedbackModal', () => {
  it('submits categorized launch feedback cleanly and renders confirmation status', async () => {
    mutateFeedbackMock.mockResolvedValueOnce({
      id: 'fb-1',
      workspaceId: 'ws-1',
      memberId: 'mem-1',
      category: FEEDBACK_CATEGORIES.BUG,
      rating: 4,
      message: 'Keyboard shortcut modal looks great on desktop.',
      pagePath: '/dashboard',
      createdAt: '2026-12-05T10:00:00.000Z',
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <FeedbackModal open onClose={vi.fn()} />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Feedback Type'), {
      target: { value: FEEDBACK_CATEGORIES.BUG },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rate 4 out of 5' }));
    fireEvent.change(screen.getByLabelText('Details'), {
      target: { value: 'Keyboard shortcut modal looks great on desktop.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send Feedback' }));

    await waitFor(() => {
      expect(mutateFeedbackMock).toHaveBeenCalledWith({
        category: FEEDBACK_CATEGORIES.BUG,
        rating: 4,
        message: 'Keyboard shortcut modal looks great on desktop.',
        pagePath: '/dashboard',
      });
    });

    expect(screen.getByRole('status')).toHaveTextContent(/v2 roadmap/i);
  });
});
