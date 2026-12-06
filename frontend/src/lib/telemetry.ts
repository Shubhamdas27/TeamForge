import { APP_CONFIG } from '@/constants';

export interface ParsedFrontendSentryDsn {
  envelopeUrl: string;
  publicKey: string;
}

export function parseFrontendSentryDsn(rawDsn: string | undefined): ParsedFrontendSentryDsn | null {
  const trimmed = rawDsn?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const projectId = parsed.pathname.replace(/^\/+/, '');
    const publicKey = parsed.username;
    if (!publicKey || !projectId || !parsed.host) {
      return null;
    }
    return {
      envelopeUrl: `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export function captureFrontendException(
  err: unknown,
  context: Record<string, string | undefined> = {},
): void {
  const parsed = parseFrontendSentryDsn(APP_CONFIG.SENTRY_DSN);
  if (!parsed || typeof fetch !== 'function') {
    return;
  }

  const errorObj = err instanceof Error ? err : new Error(String(err));
  const eventId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}abcdef123456`;

  const envelopeHeader = JSON.stringify({
    event_id: eventId,
    sent_at: new Date().toISOString(),
  });
  const itemHeader = JSON.stringify({ type: 'event' });
  const payload = JSON.stringify({
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: 'javascript',
    level: 'error',
    environment: APP_CONFIG.SENTRY_ENVIRONMENT,
    exception: {
      values: [
        {
          type: errorObj.name || 'Error',
          value: errorObj.message || 'Unknown client error',
        },
      ],
    },
    tags: { runtime: 'teamforge-web' },
    extra: context,
  });

  void fetch(parsed.envelopeUrl, {
    method: 'POST',
    keepalive: true,
    headers: {
      'Content-Type': 'application/x-sentry-envelope',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=teamforge-web/1.0, sentry_key=${parsed.publicKey}`,
    },
    body: `${envelopeHeader}\n${itemHeader}\n${payload}`,
  }).catch(() => {
    // Telemetry failures should never disrupt user flows
  });
}

let telemetryInitialized = false;

export function initGlobalErrorHandlers(): void {
  if (telemetryInitialized || typeof window === 'undefined') {
    return;
  }
  telemetryInitialized = true;

  window.addEventListener('error', (event) => {
    captureFrontendException(event.error ?? event.message, { source: 'window.error' });
  });
  window.addEventListener('unhandledrejection', (event) => {
    captureFrontendException(event.reason, { source: 'window.unhandledrejection' });
  });
}
