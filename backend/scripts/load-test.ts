import { createServer } from 'node:http';
import { type AddressInfo } from 'node:net';
import { PERMISSIONS } from '../src/shared/index.js';
import { createApp } from '../src/app.js';
import { logger } from '../src/config/logger.js';
import { prisma } from '../src/lib/prisma.js';
import { closeRedis } from '../src/lib/redis.js';
import { setRequestAuth, setRequestTenant } from '../src/lib/request-context.js';

interface LoadTestSummary {
  baseUrl: string;
  concurrency: number;
  totalRequests: number;
  durationMs: number;
  requestsPerSecond: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  statusCounts: Record<number, number>;
  errorCount: number;
}

function parseNumericArg(flag: string, fallback: number): number {
  const prefix = `${flag}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  if (!match) {
    return fallback;
  }
  const value = Number.parseInt(match.slice(prefix.length), 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function parseStringArg(flag: string): string | undefined {
  const prefix = `${flag}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

function percentile(sorted: readonly number[], pct: number): number {
  if (sorted.length === 0) {
    return 0;
  }
  const idx = Math.min(sorted.length - 1, Math.ceil((pct / 100) * sorted.length) - 1);
  return Math.round((sorted[idx] ?? 0) * 100) / 100;
}

export async function runLoadBenchmark(options?: {
  concurrency?: number;
  totalRequests?: number;
  targetBaseUrl?: string;
}): Promise<LoadTestSummary> {
  const concurrency = options?.concurrency ?? parseNumericArg('--concurrency', 100);
  const totalRequests = options?.totalRequests ?? parseNumericArg('--requests', 1000);
  const externalUrl = options?.targetBaseUrl ?? parseStringArg('--url');

  let baseUrl = externalUrl;
  let ephemeralServer: ReturnType<typeof createServer> | null = null;

  if (!baseUrl) {
    logger.level = 'silent';
    const app = createApp({
      authMiddleware: (req, _res, next) => {
        setRequestAuth(req, {
          userId: 'load-test-user',
          clerkId: 'clerk_load_test',
          email: 'loadtest@teamforge.local',
        });
        next();
      },
      tenantMiddleware: (req, _res, next) => {
        setRequestTenant(req, {
          workspaceId: '550e8400-e29b-41d4-a716-446655440000',
          memberId: '550e8400-e29b-41d4-a716-446655440010',
          roleId: 'role-load-test',
          permissions: Object.values(PERMISSIONS),
        });
        next();
      },
    });
    ephemeralServer = createServer(app);
    await new Promise<void>((resolve) => {
      ephemeralServer?.listen(0, '127.0.0.1', () => {
        resolve();
      });
    });
    const addr = ephemeralServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }

  const paths = ['/api/v1/health', '/api/v1/docs/openapi.json'];
  const latencies: number[] = [];
  const statusCounts: Record<number, number> = {};
  let errorCount = 0;
  let nextIndex = 0;

  const startedAt = performance.now();

  const worker = async (workerId: number): Promise<void> => {
    const simulatedIp = `10.0.${Math.floor(workerId / 250)}.${(workerId % 250) + 1}`;
    while (nextIndex < totalRequests) {
      const idx = nextIndex;
      nextIndex += 1;

      const path = paths[idx % paths.length] ?? '/api/v1/health';
      const reqStart = performance.now();
      try {
        const res = await fetch(`${baseUrl}${path}`, {
          headers: { 'X-Forwarded-For': simulatedIp },
        });
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        statusCounts[res.status] = (statusCounts[res.status] ?? 0) + 1;
        await res.arrayBuffer();
        if (res.status >= 500 && path !== '/api/v1/health') {
          errorCount += 1;
        }
      } catch {
        errorCount += 1;
      }
    }
  };

  try {
    const workerCount = Math.min(concurrency, totalRequests);
    await Promise.all(Array.from({ length: workerCount }, (_, workerId) => worker(workerId)));
  } finally {
    if (ephemeralServer) {
      await new Promise<void>((resolve) => {
        ephemeralServer.close(() => {
          resolve();
        });
      });
      await Promise.allSettled([prisma.$disconnect(), closeRedis()]);
    }
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
  const sortedLatencies = [...latencies].sort((a, b) => a - b);

  return {
    baseUrl,
    concurrency,
    totalRequests,
    durationMs,
    requestsPerSecond: Math.round((totalRequests / (durationMs / 1000)) * 100) / 100,
    p50Ms: percentile(sortedLatencies, 50),
    p95Ms: percentile(sortedLatencies, 95),
    p99Ms: percentile(sortedLatencies, 99),
    statusCounts,
    errorCount,
  };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('load-test.ts')
) {
  const result = await runLoadBenchmark();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.errorCount > 0) {
    process.exitCode = 1;
  }
}
