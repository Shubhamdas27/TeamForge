import { describe, expect, it } from 'vitest';
import { parseEnv } from '../config/env.js';
import { parseSentryDsn } from '../lib/monitoring.js';
import { RedisRateLimitStore } from '../middleware/rate-limit.js';

describe('Phase 10 production hardening helpers', () => {
  it('enforces required PostgreSQL, Redis, and Clerk keys in production env', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      }),
    ).toThrow(/REDIS_URL is required in production/);

    const validProd = parseEnv({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      REDIS_URL: 'redis://localhost:6379',
      CLERK_SECRET_KEY: 'sk_live_abc',
      CLERK_WEBHOOK_SECRET: 'whsec_abc',
      TRUST_PROXY_HOPS: '2',
      RATE_LIMIT_API_PER_MIN: '300',
    });

    expect(validProd.TRUST_PROXY_HOPS).toBe(2);
    expect(validProd.RATE_LIMIT_API_PER_MIN).toBe(300);
  });

  it('parses Sentry DSN into envelope endpoint cleanly and ignores invalid strings', () => {
    expect(parseSentryDsn(undefined)).toBeNull();
    expect(parseSentryDsn('not-a-url')).toBeNull();

    const parsed = parseSentryDsn('https://public123@o45000.ingest.sentry.io/987654');
    expect(parsed).toEqual({
      envelopeUrl: 'https://o45000.ingest.sentry.io/api/987654/envelope/',
      publicKey: 'public123',
      projectId: '987654',
    });
  });

  it('tracks hit counts safely in RedisRateLimitStore fallback when Redis is unconfigured', async () => {
    const store = new RedisRateLimitStore('tf:ratelimit:test:');
    store.init({ windowMs: 60_000 });

    const first = await store.increment('127.0.0.1');
    const second = await store.increment('127.0.0.1');
    expect(first.totalHits).toBe(1);
    expect(second.totalHits).toBe(2);

    const fetched = await store.get('127.0.0.1');
    expect(fetched?.totalHits).toBe(2);

    await store.decrement('127.0.0.1');
    const afterDec = await store.get('127.0.0.1');
    expect(afterDec?.totalHits).toBe(1);

    await store.resetKey('127.0.0.1');
    expect(await store.get('127.0.0.1')).toBeUndefined();
  });
});
