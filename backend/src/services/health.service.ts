import { type HealthCheckData } from '../shared/index.js';
import { pingDatabase } from '../lib/prisma.js';
import { pingRedis } from '../lib/redis.js';

export async function getHealthStatus(): Promise<HealthCheckData> {
  const [database, redis] = await Promise.all([pingDatabase(), pingRedis()]);
  const isDegraded = database === 'disconnected' || redis === 'disconnected';

  return {
    status: isDegraded ? 'degraded' : 'ok',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    services: {
      database,
      redis,
    },
  };
}
