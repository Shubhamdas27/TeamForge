import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEAD_STAGE_COLORS, type PipelineStageDto } from '../../shared';

const { mutateAsyncMock } = vi.hoisted(() => ({
  mutateAsyncMock: vi.fn(),
}));

vi.mock('../../hooks/use-leads', () => ({
  useImportLeadsCsvMutation: () => ({ mutateAsync: mutateAsyncMock, isPending: false }),
}));

import { CsvImportWizard } from './csv-import-wizard';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('CsvImportWizard', () => {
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
  ];

  it('parses pasted CSV rows, maps columns automatically, and submits bulk import', async () => {
    mutateAsyncMock.mockResolvedValueOnce({
      importedCount: 2,
      skippedCount: 0,
      errors: [],
      leads: [],
    });

    render(<CsvImportWizard open={true} onClose={vi.fn()} stages={stages} customFields={[]} />);

    const textarea = screen.getByPlaceholderText(/Alice Prospect/i);
    fireEvent.change(textarea, {
      target: {
        value:
          'Full Name,Email,Company,Value\nAlice One,alice@one.com,One Inc,5000\nBob Two,bob@two.com,Two Corp,8000',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Preview & Map Columns/i }));
    expect(screen.getByRole('button', { name: 'Import 2 Leads' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Import 2 Leads' }));

    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith({
        rows: [
          {
            name: 'Alice One',
            email: 'alice@one.com',
            company: 'One Inc',
            estimatedValue: 5000,
            customFields: {},
          },
          {
            name: 'Bob Two',
            email: 'bob@two.com',
            company: 'Two Corp',
            estimatedValue: 8000,
            customFields: {},
          },
        ],
      });
    });

    expect(screen.getByText(/Imported/i)).toBeInTheDocument();
  });
});
