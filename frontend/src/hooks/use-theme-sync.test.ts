import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/stores';
import { isPublicLightRoute, useThemeSync } from './use-theme-sync';

describe('useThemeSync', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('dark', 'light');
    useUiStore.setState({ theme: 'dark' });
  });

  it('forces light mode on public landing, legal, and auth routes even when store prefers dark', () => {
    expect(isPublicLightRoute('/')).toBe(true);
    expect(isPublicLightRoute('/privacy')).toBe(true);
    expect(isPublicLightRoute('/terms')).toBe(true);
    expect(isPublicLightRoute('/sign-in')).toBe(true);
    expect(isPublicLightRoute('/sign-up/step-1')).toBe(true);
    expect(isPublicLightRoute('/dashboard')).toBe(false);

    renderHook(() => {
      useThemeSync('/');
    });
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    renderHook(() => {
      useThemeSync('/sign-in');
    });
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('honors dark theme preference inside authenticated workspace routes', () => {
    renderHook(() => {
      useThemeSync('/dashboard');
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });
});
