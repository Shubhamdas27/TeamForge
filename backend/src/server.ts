import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { startNotificationWorkers, stopNotificationWorkers } from './jobs/email-queue.js';
import { captureBackendException } from './lib/monitoring.js';
import { prisma } from './lib/prisma.js';
import { closeRedis } from './lib/redis.js';
import { sendTransactionalEmail } from './services/email.service.js';
import { createSocketServer } from './socket/index.js';

async function bootstrap(): Promise<void> {
  const app = createApp();
  const httpServer = createServer(app);
  const io = await createSocketServer(httpServer);
  startNotificationWorkers(sendTransactionalEmail);

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'TeamForge API server listening');
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down TeamForge API server');
    await io.close();
    await new Promise<void>((resolve) => {
      httpServer.close(() => {
        resolve();
      });
    });
    await stopNotificationWorkers();
    await prisma.$disconnect();
    await closeRedis();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
    void captureBackendException(reason, { source: 'unhandledRejection' });
  });
  process.on('uncaughtException', (error) => {
    logger.error({ err: error }, 'Uncaught exception');
    void captureBackendException(error, { source: 'uncaughtException' });
    void shutdown('uncaughtException');
  });
}

void bootstrap();
