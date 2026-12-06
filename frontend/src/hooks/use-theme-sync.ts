import { useEffect } from 'react';
import { resolveEffectiveTheme, useUiStore } from '@/stores';

const PUBLIC_LIGHT_PREFIXES = ['/privacy', '/terms', '/sign-in', '/sign-up'] as const;

export function isPublicLightRoute(pathname: string): boolean {
  if (pathname === '/') {
    return true;
  }
  return PUBLIC_LIGHT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function useThemeSync(pathname?: string): void {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    const resolvedPathname =
      pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
    const applyTheme = (): void => {
      const root = document.documentElement;
      const effective = isPublicLightRoute(resolvedPathname)
        ? 'light'
        : resolveEffectiveTheme(theme);
      root.classList.remove('dark', 'light');
      root.classList.add(effective);
    };

    applyTheme();

    if (
      isPublicLightRoute(resolvedPathname) ||
      theme !== 'system' ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', applyTheme);
    return () => {
      mediaQuery.removeEventListener('change', applyTheme);
    };
  }, [theme, pathname]);
}
