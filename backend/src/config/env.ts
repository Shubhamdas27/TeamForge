import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

// Avoid leaking local developer .env credentials/DB state into isolated unit tests
if (process.env['NODE_ENV'] !== 'test') {
  loadDotenv();
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  RATE_LIMIT_API_PER_MIN: z.coerce.number().int().min(10).max(5000).default(180),
  RATE_LIMIT_AUTH_PER_MIN: z.coerce.number().int().min(1).max(500).default(10),
  RATE_LIMIT_WRITE_PER_MIN: z.coerce.number().int().min(5).max(1000).default(60),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  CLERK_PUBLISHABLE_KEY: z.string().optional(),
  CLERK_SECRET_KEY: z.string().optional(),
  CLERK_WEBHOOK_SECRET: z.string().optional(),
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET_NAME: z.string().optional(),
  API_PUBLIC_URL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('TeamForge <noreply@teamforge.local>'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:noreply@teamforge.local'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z
    .string()
    .default('http://localhost:4000/api/v1/integrations/google-calendar/callback'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRO_PRICE_ID: z.string().optional(),
  STRIPE_ENTERPRISE_PRICE_ID: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  SENTRY_ENVIRONMENT: z.string().default('production'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.parse(rawEnv);

  if (parsed.NODE_ENV === 'production') {
    const requiredProdKeys: readonly (keyof Pick<
      AppEnv,
      'DATABASE_URL' | 'REDIS_URL' | 'CLERK_SECRET_KEY' | 'CLERK_WEBHOOK_SECRET'
    >)[] = ['DATABASE_URL', 'REDIS_URL', 'CLERK_SECRET_KEY', 'CLERK_WEBHOOK_SECRET'];

    for (const key of requiredProdKeys) {
      if (!parsed[key]) {
        throw new Error(`${key} is required in production`);
      }
    }
  }

  return parsed;
}

export const env: AppEnv = parseEnv();
