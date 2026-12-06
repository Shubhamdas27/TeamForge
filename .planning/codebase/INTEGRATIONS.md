# External Integrations

## Status key

- **Active in application flow**: source code executes the integration when its configuration is present.
- **Optional / graceful fallback**: implemented, but behavior degrades safely when configuration is absent.
- **Local infrastructure**: supplied for development rather than a third-party SaaS call.

## Runtime services

| Integration | Status | What it does | Configuration and key paths |
|---|---|---|---|
| PostgreSQL + Prisma | Active; local infrastructure | Persists all product data and migrations. | `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/src/lib/prisma.ts`; `DATABASE_URL`; local Postgres 16 in `docker-compose.yml` |
| Redis | Active when configured; local infrastructure | Health check, dashboard cache, Socket.IO scale-out adapter, and BullMQ backing store. | `backend/src/lib/redis.ts`, `backend/src/services/dashboard-cache.service.ts`, `backend/src/socket/index.ts`, `backend/src/jobs/email-queue.ts`; `REDIS_URL`; local Redis 7 in `docker-compose.yml` |
| Clerk | Active when configured | Browser sign-in/up/session provider; API bearer-token verification; Clerk user lifecycle webhook. | `frontend/src/app/app.tsx`, `frontend/src/app/auth/`; `backend/src/lib/clerk.ts`, `backend/src/services/auth.service.ts`, `backend/src/routes/auth.ts`; Clerk publishable/secret/webhook variables |
| Socket.IO | Active in the live app | Authenticated chat/presence/typing and server event delivery over the shared HTTP server. Redis adapter is enabled only if Redis connects. | `frontend/src/lib/socket-client.ts`, `frontend/src/hooks/use-chat-socket.ts`, `backend/src/socket/index.ts`, `backend/src/socket/emitter.ts`; `VITE_WS_URL`, `CORS_ORIGIN`, optional `REDIS_URL` |

### PostgreSQL and tenant scope

The API owns database access through Prisma. `backend/src/lib/prisma.ts` includes a `createTenantPrisma(workspaceId)` extension that adds workspace scoping for recognized tenant models and filters recognized soft-deleted models. This is an application-enforced tenant guard layered on top of the shared PostgreSQL database; it is not PostgreSQL row-level security.

## Optional product integrations

| Integration | Status | Behavior when configured | Fallback / absent-configuration behavior | Key paths |
|---|---|---|---|---|
| AWS S3 or S3-compatible object storage | Optional / graceful fallback | Creates five-minute signed PUT URLs and public object URLs with workspace-prefixed keys. | In non-production, signed API routes store files under `backend/uploads/`; production rejects uploads if S3 is unconfigured. | `backend/src/services/upload.service.ts`, `backend/src/routes/uploads.ts`; `AWS_REGION`, access keys, `S3_BUCKET_NAME` |
| Resend | Optional / graceful fallback | Sends transactional notification email using Resend's REST endpoint. | Logs that delivery was skipped when no API key exists; errors are logged rather than thrown to the user flow. | `backend/src/services/email.service.ts`; `RESEND_API_KEY`, `EMAIL_FROM` |
| BullMQ email worker | Optional / graceful fallback | Queues email jobs with three retries, exponential backoff, concurrency five, and retained job history. | If Redis is absent, tests run, or enqueueing fails, sends through the email sender directly. | `backend/src/jobs/email-queue.ts`, started in `backend/src/server.ts`; `REDIS_URL` |
| Browser Web Push | Optional / graceful fallback | Stores browser subscriptions per workspace/member and sends VAPID-encrypted push notifications. The service worker displays the notification and opens its target route. | Push dispatch is skipped and logged until VAPID keys exist; expired subscriptions are removed. | `frontend/public/sw.js`, `frontend/src/hooks/use-notifications.ts`, `backend/src/services/web-push.service.ts`; VAPID variables |
| Google Calendar | Optional / graceful fallback | OAuth2 connects a member's Google calendar, stores tokens, and syncs approved leaves/holidays through the Calendar REST API. | Without OAuth configuration, the same sync flow returns an ICS calendar export preview. | `backend/src/services/google-calendar.service.ts`, `backend/src/routes/integrations.ts`, `frontend/src/components/notifications/google-calendar-card.tsx`; Google OAuth variables |
| Stripe | Optional / graceful fallback | Creates Checkout and Billing Portal sessions and validates signed webhook events to synchronize subscriptions. | Billing service supports demo/local paths when a Stripe client or price ID is absent; protected endpoints remain implemented. | `backend/src/services/billing.service.ts`, `backend/src/services/billing-helpers.ts`, `backend/src/routes/billing.ts`; Stripe secret, webhook secret, and plan price variables |
| Sentry HTTP ingestion | Optional / graceful fallback | Client and server each post lightweight exception envelopes directly to the configured Sentry DSN. | Exception reporting becomes a no-op when DSN is absent or during backend tests. | `frontend/src/lib/telemetry.ts`, `backend/src/lib/monitoring.ts`; `VITE_SENTRY_DSN`, `SENTRY_DSN`, environment variables |

## Authentication and webhook boundaries

Clerk is the primary identity provider. The frontend installs `ClerkProvider` only if its public key is configured; hooks obtain session tokens and pass them to the API. `backend/src/lib/clerk.ts` verifies bearer tokens with Clerk, and may query Clerk for the user's email if it is missing from token claims.

Clerk user-event webhooks are exposed at `POST /api/v1/auth/webhook`. `backend/src/app.ts` captures the raw JSON body, while `backend/src/services/auth.service.ts` validates Svix headers using `CLERK_WEBHOOK_SECRET` before applying the event.

Stripe's webhook is `POST /api/v1/billing/webhook`; `backend/src/services/billing.service.ts` verifies its signature against the same raw request body. Google Calendar's browser callback is `GET /api/v1/integrations/google-calendar/callback`; it uses an HMAC-signed, short-lived state value rather than an API bearer token (`backend/src/services/google-calendar.service.ts`).

## HTTP and browser integration points

- The browser API client (`frontend/src/lib/api-client.ts`) uses `VITE_API_URL`, adds a Clerk bearer token when available, and adds `x-workspace-id` for tenant selection.
- The backend accepts the configured comma-separated `CORS_ORIGIN` set with credentials (`backend/src/app.ts`); Socket.IO uses the same origin setting (`backend/src/socket/index.ts`).
- The public service worker (`frontend/public/sw.js`) receives Web Push payloads, shows a notification, and focuses/navigates an existing client or opens a new window.
- The backend's OpenAPI document is generated in code at `backend/src/docs/openapi.ts`; documentation is served through routes from `backend/src/routes/docs.ts`.

## Deployment dependencies

The API is deployable as a Docker image, and `backend/railway.toml` is configured to run database migrations before a Railway deploy and use `/api/v1/health` as its healthcheck. The frontend's `frontend/vercel.json` provides deployment routing headers/rewrites for a Vercel-style static SPA. Neither deployment descriptor contains live credentials.

## Configuration inventory

The non-secret configuration names and intended phases are documented in `backend/.env.example` and `frontend/.env.example`. Real `.env` files were intentionally not inspected for this map. Production startup explicitly requires only `DATABASE_URL`, `REDIS_URL`, `CLERK_SECRET_KEY`, and `CLERK_WEBHOOK_SECRET` (`backend/src/config/env.ts`); the other third-party integrations remain opt-in.
