import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { healthController } from './controllers/health.controller.js';
import { setRawBody } from './lib/request-context.js';
import { asyncHandler } from './utils/async-handler.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiRateLimiter } from './middleware/rate-limit.js';
import { createApiV1Router, type ApiRouterDeps } from './routes/index.js';

export function createApp(deps: ApiRouterDeps = {}): Express {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(apiRateLimiter);
  app.use('/api/v1/uploads/local', express.raw({ type: '*/*', limit: '10mb' }));
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        setRawBody(req, buf);
      },
    }),
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: env.NODE_ENV !== 'test',
    }),
  );

  app.get('/health', asyncHandler(healthController));
  app.use('/api/v1', createApiV1Router(deps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
