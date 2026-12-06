import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PageVersionDiffDto, PageVersionDto } from '../../shared';
import { KbVersionHistoryPanel } from './kb-version-history-panel';

const mockDiffData: PageVersionDiffDto = {
  pageId: 'page-1',
  fromVersion: {
    id: 'ver-1',
    versionNumber: 1,
    title: 'Initial Guide',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  toVersion: {
    id: 'ver-2',
    versionNumber: 2,
    title: 'Updated Guide',
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  titleChanged: true,
  lines: [
    { type: 'unchanged', lineNumberOld: 1, lineNumberNew: 1, text: 'Line unchanged' },
    { type: 'removed', lineNumberOld: 2, lineNumberNew: null, text: 'Old line removed' },
    { type: 'added', lineNumberOld: null, lineNumberNew: 2, text: 'New line added' },
  ],
};

const mutateAsyncMock = vi
  .fn<(input: { pageId: string; versionId: string }) => Promise<void>>()
  .mockResolvedValue(undefined);

vi.mock('../../hooks/use-kb', () => ({
  usePageVersionDiffQuery: () => ({
    data: mockDiffData,
    isLoading: false,
  }),
  useRestorePageVersionMutation: () => ({
    isPending: false,
    mutateAsync: mutateAsyncMock,
  }),
}));

afterEach(() => {
  cleanup();
  mutateAsyncMock.mockClear();
});

const VERSIONS: PageVersionDto[] = [
  {
    id: 'ver-2',
    workspaceId: 'ws-1',
    pageId: 'page-1',
    versionNumber: 2,
    title: 'Updated Guide',
    contentHtml: '<p>New line added</p>',
    contentMarkdown: 'New line added',
    changeSummary: 'Clarified deployment step',
    createdById: 'mem-1',
    createdBy: {
      memberId: 'mem-1',
      userId: 'usr-1',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    },
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'ver-1',
    workspaceId: 'ws-1',
    pageId: 'page-1',
    versionNumber: 1,
    title: 'Initial Guide',
    contentHtml: '<p>Old line removed</p>',
    contentMarkdown: 'Old line removed',
    changeSummary: 'Initial draft',
    createdById: 'mem-1',
    createdBy: {
      memberId: 'mem-1',
      userId: 'usr-1',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    },
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

describe('KbVersionHistoryPanel', () => {
  it('renders versions and line diff and restores the selected version', async () => {
    const onClose = vi.fn<() => void>();

    render(
      <KbVersionHistoryPanel
        open={true}
        onClose={onClose}
        pageId="page-1"
        versions={VERSIONS}
        canWrite={true}
      />,
    );

    expect(screen.getByText('Version History & Diff (2)')).toBeTruthy();
    expect(screen.getByText('Old line removed')).toBeTruthy();
    expect(screen.getByText('New line added')).toBeTruthy();
    expect(screen.getByText('Clarified deployment step')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Restore v2' }));

    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith({
        pageId: 'page-1',
        versionId: 'ver-2',
      });
      expect(onClose).toHaveBeenCalled();
    });
  });
});
