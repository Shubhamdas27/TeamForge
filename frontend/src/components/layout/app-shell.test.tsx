import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppShell } from './app-shell';

describe('AppShell', () => {
  it('should render workspace bar, context sidebar, header, and outlet content', async () => {
    const user = userEvent.setup();
    const testQueryClient = new QueryClient();

    render(
      <QueryClientProvider client={testQueryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/" element={<AppShell />}>
              <Route path="dashboard" element={<div>Dashboard Content Ready</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByLabelText('Workspace navigation')).toBeInTheDocument();
    expect(screen.getByLabelText('Context sidebar')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Content Ready')).toBeInTheDocument();

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    await user.click(collapseBtn);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });
});
