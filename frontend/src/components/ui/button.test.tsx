import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('should render children and invoke onClick', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<Button onClick={handleClick}>Create Workspace</Button>);

    const button = screen.getByRole('button', { name: 'Create Workspace' });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should respect disabled prop', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <Button disabled onClick={handleClick}>
        Disabled
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Disabled' });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('should distinguish compact workspace md buttons from 48px lg CTA buttons', () => {
    render(
      <div>
        <Button size="md">Save</Button>
        <Button size="lg">Start Free Workspace</Button>
      </div>,
    );

    expect(screen.getByRole('button', { name: 'Save' }).className).toContain('h-9');
    expect(screen.getByRole('button', { name: 'Start Free Workspace' }).className).toContain('h-12');
  });
});
