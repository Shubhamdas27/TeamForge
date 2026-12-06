import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/stores';
import { OnboardingTourModal } from './onboarding-tour-modal';

beforeEach(() => {
  useUiStore.setState({ tourOpen: true, hasCompletedTour: false });
});

afterEach(() => {
  cleanup();
});

describe('OnboardingTourModal', () => {
  it('steps through onboarding walkthrough and persists completion', () => {
    render(
      <MemoryRouter>
        <OnboardingTourModal />
      </MemoryRouter>,
    );

    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Finish Tour' }));
    expect(useUiStore.getState().tourOpen).toBe(false);
    expect(useUiStore.getState().hasCompletedTour).toBe(true);
  });
});
