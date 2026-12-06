export const APP_CONFIG = {
  APP_NAME: (import.meta.env['VITE_APP_NAME'] as string | undefined) ?? 'TeamForge',
  SUPPORT_EMAIL:
    (import.meta.env['VITE_SUPPORT_EMAIL'] as string | undefined) ?? 'support@teamforge.app',
  API_URL: (import.meta.env['VITE_API_URL'] as string | undefined) ?? 'http://localhost:4000',
  WS_URL: (import.meta.env['VITE_WS_URL'] as string | undefined) ?? 'http://localhost:4000',
  CLERK_PUBLISHABLE_KEY:
    (import.meta.env['VITE_CLERK_PUBLISHABLE_KEY'] as string | undefined) ?? '',
  SENTRY_DSN: (import.meta.env['VITE_SENTRY_DSN'] as string | undefined) ?? '',
  SENTRY_ENVIRONMENT:
    (import.meta.env['VITE_SENTRY_ENVIRONMENT'] as string | undefined) ??
    (import.meta.env.MODE || 'development'),
} as const;

export function isClerkConfigured(): boolean {
  return (
    APP_CONFIG.CLERK_PUBLISHABLE_KEY.length > 0 &&
    !APP_CONFIG.CLERK_PUBLISHABLE_KEY.includes('replace_me')
  );
}

export const APP_MODULES = {
  DASHBOARD: 'dashboard',
  CHAT: 'chat',
  TEAMS: 'teams',
  HR: 'hr',
  LEADS: 'leads',
  KB: 'kb',
  SETTINGS: 'settings',
} as const;

export type AppModule = (typeof APP_MODULES)[keyof typeof APP_MODULES];
