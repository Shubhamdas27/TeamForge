import {
  DASHBOARD_CACHE_TTL_SECONDS,
  type DashboardScope,
  type DashboardStatsResponseDto,
} from '../shared/index.js';
import { logger } from '../config/logger.js';
import { getRedisClient } from '../lib/redis.js';

export interface DashboardCacheKeyParams {
  workspaceId: string;
  scope: DashboardScope;
  actorKey: string;
  startDate: string;
  endDate: string;
  permSignature: string;
}

export function buildDashboardStatsCacheKey(params: DashboardCacheKeyParams): string {
  return [
    'tf',
    params.workspaceId,
    'dashboard',
    'stats',
    params.scope,
    params.actorKey,
    params.startDate,
    params.endDate,
    params.permSignature,
  ].join(':');
}

async function ensureConnectedRedis() {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  try {
    if (client.status === 'wait') {
      await client.connect();
    }
    return client;
  } catch (error) {
    logger.warn({ err: error }, 'Redis unavailable for dashboard cache');
    return null;
  }
}

export async function readCachedDashboardStats(
  cacheKey: string,
): Promise<DashboardStatsResponseDto | null> {
  const client = await ensureConnectedRedis();
  if (!client) {
    return null;
  }

  try {
    const raw = await client.get(cacheKey);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || !('scope' in parsed)) {
      return null;
    }

    return parsed as DashboardStatsResponseDto;
  } catch (error) {
    logger.warn({ err: error, cacheKey }, 'Failed to read dashboard stats from Redis');
    return null;
  }
}

export async function writeCachedDashboardStats(
  cacheKey: string,
  payload: DashboardStatsResponseDto,
): Promise<void> {
  const client = await ensureConnectedRedis();
  if (!client) {
    return;
  }

  try {
    await client.set(cacheKey, JSON.stringify(payload), 'EX', DASHBOARD_CACHE_TTL_SECONDS);
  } catch (error) {
    logger.warn({ err: error, cacheKey }, 'Failed to write dashboard stats to Redis');
  }
}

export async function invalidateWorkspaceDashboardCache(workspaceId: string): Promise<void> {
  const client = await ensureConnectedRedis();
  if (!client) {
    return;
  }

  try {
    const pattern = `tf:${workspaceId}:dashboard:stats:*`;
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch (error) {
    logger.warn({ err: error, workspaceId }, 'Failed to invalidate workspace dashboard cache');
  }
}
