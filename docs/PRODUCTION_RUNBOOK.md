# TeamForge Production Launch Runbook (Phase 10)

## 1. Production Infrastructure & DNS / SSL Checklist

| Service | Configuration | Verification |
| --- | --- | --- |
| **PostgreSQL (Neon)** | Provision production database, set pooled connection string (`DATABASE_URL`) and enable **Daily Automated PITR Backups** (7–30 day retention). | `prisma migrate status` reports all `9` migrations applied. |
| **Redis (Upstash)** | Provision TLS Redis endpoint (`REDIS_URL=rediss://...`). Powers Express rate limits (`RedisRateLimitStore`), dashboard analytics cache, BullMQ email workers, and `@socket.io/redis-adapter`. | `/api/v1/health` reports `"redis": "connected"`. |
| **API Host (Railway)** | Deploy from `backend/Dockerfile` (`USER node`, multi-stage build) with `backend/railway.toml` (`preDeployCommand = "pnpm exec prisma migrate deploy"`, `healthcheckPath = "/api/v1/health"`). Set `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`. | `GET https://api.<domain>/api/v1/health` returns HTTP `200`. |
| **Frontend CDN (Vercel)** | Root directory `frontend/`, build `pnpm build`, output `dist`, SPA rewrites in `frontend/vercel.json`. Set `VITE_API_URL`, `VITE_WS_URL`, `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SENTRY_DSN`, `VITE_APP_NAME`, `VITE_SUPPORT_EMAIL`. | Landing (`/`), `/privacy`, `/terms`, `/sign-in`, `/dashboard` load over HTTPS. |
| **Custom Domain & SSL** | Point `CNAME` `api.<domain>` to Railway and `<domain>` / `www.<domain>` to Vercel; verify TLS certificates, `CORS_ORIGIN=https://<domain>`, and `FRONTEND_URL=https://<domain>`. | HSTS / TLS valid in browser DevTools with zero CORS errors. |
| **Auth (Clerk)** | Switch to live Clerk production keys (`CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `VITE_CLERK_PUBLISHABLE_KEY`) and configure webhook endpoint `POST https://api.<domain>/api/v1/auth/webhook`. | Test signup creates DB `User` cleanly via Svix webhook. |
| **Billing (Stripe)** | Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRO_PRICE_ID`, `STRIPE_ENTERPRISE_PRICE_ID` and subscribe webhook `POST https://api.<domain>/api/v1/billing/webhook` to `checkout.session.completed`, `customer.subscription.*`, and `invoice.paid`. | Test checkout session + Customer Portal redirect. |
| **Email & Calendar** | Verify custom sending domain in Resend (SPF + DKIM DNS records, `RESEND_API_KEY`, `EMAIL_FROM`), generate Web Push VAPID keys (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`), and register Google OAuth redirect (`https://api.<domain>/api/v1/integrations/google-calendar/callback`). | Leave request notification email + Calendar sync succeed. |

---

## 2. Monitoring & Alerting Setup

- **Error Telemetry (Sentry Envelope Ingestion):**
  - Backend: Set `SENTRY_DSN` and `SENTRY_ENVIRONMENT=production` on Railway. Unexpected 5xx Express errors ([error.ts](file:///e:/Projects/Crazy/backend/src/middleware/error.ts)) and `unhandledRejection` / `uncaughtException` events ([server.ts](file:///e:/Projects/Crazy/backend/src/server.ts)) forward cleanly to Sentry via [monitoring.ts](file:///e:/Projects/Crazy/backend/src/lib/monitoring.ts).
  - Frontend: Set `VITE_SENTRY_DSN` on Vercel. React `<ErrorBoundary>` catches and global `window.error` / `unhandledrejection` events forward via [telemetry.ts](file:///e:/Projects/Crazy/frontend/src/lib/telemetry.ts).
- **Availability Monitoring (UptimeRobot / BetterStack):**
  - Monitor URL: `https://api.<domain>/api/v1/health` (interval: `60s`, expected HTTP status: `200`; returns HTTP `503` automatically whenever PostgreSQL or Redis becomes `"disconnected"`).
  - Also monitor `https://<domain>/` (`200 OK`) for frontend CDN uptime.

---

## 3. Rate Limiting Configuration

Configured in [rate-limit.ts](file:///e:/Projects/Crazy/backend/src/middleware/rate-limit.ts) with distributed Redis storage (`RedisRateLimitStore` prefix `tf:ratelimit:*`):

| Limiter | Env Key | Default (`prod`) | Scope |
| --- | --- | --- | --- |
| `apiRateLimiter` | `RATE_LIMIT_API_PER_MIN` | `180` req/min | Global REST endpoints per IP (`trust proxy = TRUST_PROXY_HOPS`) |
| `authRateLimiter` | `RATE_LIMIT_AUTH_PER_MIN` | `10` req/min | Clerk webhook & auth endpoints per IP |
| `writeRateLimiter` | `RATE_LIMIT_WRITE_PER_MIN` | `60` req/min | High-value mutations (`invite`, `billing`, `feedback`) per authenticated `userId` or IP |

---

## 4. Database Backups & Recovery Drill

- Rely primarily on **Neon automated daily PITR snapshots**.
- Run supplemental compressed backups anytime via [backup-db.sh](file:///e:/Projects/Crazy/scripts/backup-db.sh) or [backup-db.ps1](file:///e:/Projects/Crazy/scripts/backup-db.ps1):
  ```bash
  DATABASE_URL="postgresql://..." bash scripts/backup-db.sh
  ```
- Test restore into an empty staging database with `pg_restore --clean --if-exists --dbname="$STAGING_DATABASE_URL" backups/teamforge_<timestamp>.dump`.

---

## 5. Load Testing (`100 Concurrent Users per Workspace`)

Verify API throughput & `p95 < 200ms` SLA using [load-test.ts](file:///e:/Projects/Crazy/backend/scripts/load-test.ts):

```bash
# Ephemeral local Express benchmark (100 concurrent virtual users, 1000 requests)
pnpm --dir backend run test:load -- --concurrency=100 --requests=1000

# Live staging API benchmark
pnpm --dir backend run test:load -- --concurrency=100 --requests=2000 --url=https://staging-api.example.com
```

---

## 6. Public Launch & v2 Roadmap Feedback Loop

- **Launch Channels Checklist:**
  - Product Hunt gallery + tagline (*"Unified workspace for team chat, HR portal, CRM leads & wiki—flat monthly pricing"*), live demo credentials / video walkthrough, maker comment covering multi-tenant SaaS architecture.
  - Hacker News `Show HN` technical post highlighting multi-tenant PostgreSQL Prisma isolation, Socket.io Redis pub/sub scaling, and flat workspace pricing.
  - X / Twitter launch thread linking interactive module previews (`https://<domain>/#previews`).
- **v2 Roadmap Triage:**
  - Authenticated users can submit categorized feedback (`bug`, `feature`, `general`) + 1–5 rating directly from the top bar Feedback modal (`POST /api/v1/feedback`, stored in PostgreSQL `feedback` table).
  - Workspace admins query submissions via `GET /api/v1/feedback` to group requests into the v2 backlog.
