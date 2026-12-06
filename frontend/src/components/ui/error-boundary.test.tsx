import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './error-boundary';

afterEach(() => {
  cleanup();
});

function ProblemChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Rendered crash sample');
  }
  return <div>Recovered Content</div>;
}

describe('ErrorBoundary', () => {
  it('renders error fallback UI when child throws and resets via Try Again', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let broken = true;

    const { rerender } = render(
      <ErrorBoundary fallbackTitle="Custom Error Title">
        <ProblemChild shouldThrow={broken} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Custom Error Title')).toBeInTheDocument();
    expect(screen.getByText('Rendered crash sample')).toBeInTheDocument();

    broken = false;
    rerender(
      <ErrorBoundary fallbackTitle="Custom Error Title">
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.getByText('Recovered Content')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
