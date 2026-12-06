import rateLimit, { type ClientRateLimitInfo, type Options, type Store } from 'express-rate-limit';
import { ERROR_CODES } from '../shared/index.js';
import { env } from '../config/env.js';
import { getRedisClient } from '../lib/redis.js';
import { getRequestAuth } from '../lib/request-context.js';

interface MemoryHitBucket {
  hits: number;
  resetAtMs: number;
}

export class RedisRateLimitStore implements Store {
  public readonly prefix: string;
  public readonly localKeys = false;
  private windowMs = 60_000;
  private readonly fallback = new Map<string, MemoryHitBucket>();

  public constructor(prefix: string) {
    this.prefix = prefix;
  }

  public init(options: Pick<Options, 'windowMs'>): void {
    this.windowMs = options.windowMs;
  }

  private formatKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private incrementFallback(key: string): ClientRateLimitInfo {
    const now = Date.now();
    const existing = this.fallback.get(key);
    if (!existing || existing.resetAtMs <= now) {
      const nextBucket: MemoryHitBucket = { hits: 1, resetAtMs: now + this.windowMs };
      this.fallback.set(key, nextBucket);
      return { totalHits: 1, resetTime: new Date(nextBucket.resetAtMs) };
    }
    existing.hits += 1;
    return { totalHits: existing.hits, resetTime: new Date(existing.resetAtMs) };
  }

  public async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const redis = getRedisClient();
    if (!redis) {
      const bucket = this.fallback.get(key);
      if (!bucket || bucket.resetAtMs <= Date.now()) {
        return undefined;
      }
      return { totalHits: bucket.hits, resetTime: new Date(bucket.resetAtMs) };
    }

    try {
      const namespaced = this.formatKey(key);
      const [rawCount, pttl] = await Promise.all([redis.get(namespaced), redis.pttl(namespaced)]);
      if (!rawCount) {
        return undefined;
      }
      const totalHits = Number.parseInt(rawCount, 10);
      const ttlMs = pttl > 0 ? pttl : this.windowMs;
      return {
        totalHits: Number.isNaN(totalHits) ? 0 : totalHits,
        resetTime: new Date(Date.now() + ttlMs),
      };
    } catch {
      return undefined;
    }
  }

  public async increment(key: string): Promise<ClientRateLimitInfo> {
    const redis = getRedisClient();
    if (!redis) {
      return this.incrementFallback(key);
    }

    try {
      const namespaced = this.formatKey(key);
      const totalHits = await redis.incr(namespaced);
      let pttl = await redis.pttl(namespaced);
      if (totalHits === 1 || pttl < 0) {
        await redis.pexpire(namespaced, this.windowMs);
        pttl = this.windowMs;
      }
      return {
        totalHits,
        resetTime: new Date(Date.now() + (pttl > 0 ? pttl : this.windowMs)),
      };
    } catch {
      return this.incrementFallback(key);
    }
  }

  public async decrement(key: string): Promise<void> {
    const redis = getRedisClient();
    if (!redis) {
      const bucket = this.fallback.get(key);
      if (bucket && bucket.hits > 0) {
        bucket.hits -= 1;
      }
      return;
    }

    try {
      await redis.decr(this.formatKey(key));
    } catch {
      // Ignore transient Redis decrement failures
    }
  }

  public async resetKey(key: string): Promise<void> {
    this.fallback.delete(key);
    const redis = getRedisClient();
    if (!redis) {
      return;
    }
    try {
      await redis.del(this.formatKey(key));
    } catch {
      // Ignore transient Redis cleanup failures
    }
  }

  public resetAll(): void {
    this.fallback.clear();
  }
}

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 2000 : env.RATE_LIMIT_API_PER_MIN,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new RedisRateLimitStore('tf:ratelimit:api:'),
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many requests, please try again later.',
    },
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 200 : env.RATE_LIMIT_AUTH_PER_MIN,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new RedisRateLimitStore('tf:ratelimit:auth:'),
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many authentication attempts, please wait one minute.',
    },
  },
});

export const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 500 : env.RATE_LIMIT_WRITE_PER_MIN,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new RedisRateLimitStore('tf:ratelimit:write:'),
  validate: false,
  keyGenerator: (req) => {
    const auth = getRequestAuth(req);
    return auth ? `user:${auth.userId}` : `ip:${req.ip ?? 'unknown'}`;
  },
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many write operations, please slow down briefly.',
    },
  },
});
