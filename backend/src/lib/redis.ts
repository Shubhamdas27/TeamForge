import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (!env.REDIS_URL) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
    });

    redisClient.on('error', (error: Error) => {
      logger.warn({ err: error }, 'Redis connection error');
    });
  }

  return redisClient;
}

export async function pingRedis(): Promise<'connected' | 'disconnected' | 'unconfigured'> {
  const client = getRedisClient();
  if (!client) {
    return 'unconfigured';
  }

  try {
    if (client.status === 'wait') {
      await client.connect();
    }
    await client.ping();
    return 'connected';
  } catch {
    return 'disconnected';
  }
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}
