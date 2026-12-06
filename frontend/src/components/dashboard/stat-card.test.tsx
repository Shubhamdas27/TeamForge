import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatCard } from './stat-card';

class ResizeObserverStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

afterEach(() => {
  cleanup();
});

describe('StatCard', () => {
  it('renders metric value, subtitle, badge, and sparkline container', () => {
    render(
      <StatCard
        title="Team Overview"
        value={14}
        subtitle="11 active · 3 inactive · 3 teams"
        badgeText="2 invited"
        badgeVariant="info"
        sparkline={[
          { date: '12-01', value: 4 },
          { date: '12-02', value: 7 },
          { date: '12-03', value: 11 },
        ]}
      />,
    );

    expect(screen.getByText('Team Overview')).toBeTruthy();
    expect(screen.getByText('14')).toBeTruthy();
    expect(screen.getByText('11 active · 3 inactive · 3 teams')).toBeTruthy();
    expect(screen.getByText('2 invited')).toBeTruthy();
    expect(screen.getByLabelText('Team Overview trend sparkline')).toBeTruthy();
  });
});
