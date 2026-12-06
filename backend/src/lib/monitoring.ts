import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface ParsedSentryDsn {
  envelopeUrl: string;
  publicKey: string;
  projectId: string;
}

export function parseSentryDsn(rawDsn: string | undefined): ParsedSentryDsn | null {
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
      projectId,
    };
  } catch {
    return null;
  }
}

export interface MonitoringErrorContext {
  path?: string;
  method?: string;
  workspaceId?: string;
  source?: string;
}

export async function captureBackendException(
  err: unknown,
  context: MonitoringErrorContext = {},
): Promise<boolean> {
  if (env.NODE_ENV === 'test') {
    return false;
  }

  const parsed = parseSentryDsn(env.SENTRY_DSN);
  if (!parsed) {
    return false;
  }

  const errorObj = err instanceof Error ? err : new Error(String(err));
  const eventId = crypto.randomUUID().replace(/-/g, '');
  const envelopeHeader = JSON.stringify({
    event_id: eventId,
    sent_at: new Date().toISOString(),
  });
  const itemHeader = JSON.stringify({ type: 'event' });
  const eventPayload = JSON.stringify({
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: 'node',
    level: 'error',
    environment: env.SENTRY_ENVIRONMENT,
    exception: {
      values: [
        {
          type: errorObj.name || 'Error',
          value: errorObj.message || 'Unknown error',
        },
      ],
    },
    tags: {
      runtime: 'teamforge-api',
      ...(context.method ? { method: context.method } : {}),
      ...(context.source ? { source: context.source } : {}),
    },
    extra: {
      ...(context.path ? { path: context.path } : {}),
      ...(context.workspaceId ? { workspaceId: context.workspaceId } : {}),
    },
  });

  try {
    const response = await fetch(parsed.envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=teamforge/1.0, sentry_key=${parsed.publicKey}`,
      },
      body: `${envelopeHeader}\n${itemHeader}\n${eventPayload}`,
      signal: AbortSignal.timeout(3000),
    });
    return response.ok;
  } catch (reportErr) {
    logger.debug({ err: reportErr }, 'Sentry exception telemetry dispatch skipped');
    return false;
  }
}
