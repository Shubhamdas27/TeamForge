import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TeamForgeLogo, TeamForgeMark } from './brand-logos';

describe('TeamForge brand logos', () => {
  it('renders accessible SVG emblem across color, badge, inverse, and mono variants', () => {
    const { rerender, container } = render(<TeamForgeMark variant="color" size="lg" />);
    expect(screen.getByRole('img', { name: 'TeamForge logo' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 32 32');

    rerender(<TeamForgeMark variant="badge" size="md" />);
    expect(container.querySelector('rect[rx="8"]')).toHaveAttribute('fill', '#1875EE');

    rerender(<TeamForgeMark variant="inverse" size="sm" />);
    expect(container.querySelector('svg')).toHaveClass('h-5', 'w-5');

    rerender(<TeamForgeMark variant="mono" size="xs" decorative />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders horizontal TeamForgeLogo lockup with optional tagline', () => {
    render(<TeamForgeLogo variant="badge" size="md" tagline="Unified Suite" />);
    expect(screen.getByText('TeamForge')).toBeInTheDocument();
    expect(screen.getByText('Unified Suite')).toBeInTheDocument();
  });
});
