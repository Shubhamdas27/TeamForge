'use client';

import Lenis from 'lenis';
import { type ReactNode, useEffect } from 'react';

export interface LenisProviderProps {
  children: ReactNode;
  enabled?: boolean;
}

/**
 * Enables Lenis smooth scrolling exclusively on public document-scroll pages
 * while automatically disabling itself under prefers-reduced-motion or test modes.
 */
export function LenisProvider({ children, enabled = true }: LenisProviderProps) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || import.meta.env.MODE === 'test') {
      return;
    }

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number): void => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };

    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [enabled]);

  return <>{children}</>;
}
