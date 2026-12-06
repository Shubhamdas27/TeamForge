# Architecture

## Snapshot

TeamForge is a multi-tenant, browser-first SaaS workspace. It is currently a two-application repository rather than a monorepo package workspace:

- `frontend/` is a React single-page application.
- `backend/` is an Express API and Socket.io server.
- PostgreSQL is the system of record; Redis is an optional cache, queue, and Socket.io scale-out dependency.

The intended scope is broader than a prototype: chat, organisation/roles, HR, CRM, knowledge base, dashboards, billing, notifications, uploads, and Google Calendar all have source code, routes, services, and Prisma models. The source is the authority for this map; design statements in `Architecture.md` at the repository root are aspirational where they conflict with code.

## Runtime topology

```text
Browser
  ├─ React Router + route pages + reusable components
  ├─ Clerk browser SDK obtains JWT
  ├─ REST fetch: Authorization: Bearer <JWT>, x-workspace-id: <UUID>
  └─ Socket.io client: JWT in handshake auth
          │
          ├── HTTP /api/v1  ──────────> Express application
          │                                   ├─ middleware, controller, service layers
          │                                   ├─ Prisma ──────────────> PostgreSQL
          │                                   ├─ ioredis/BullMQ ──────> Redis (when configured)
          │                                   ├─ optional S3 presigned uploads
          │                                   ├─ optional Stripe, Resend, web-push, Google OAuth
          │                                   └─ Socket emitter
          └── WebSocket ──────────────> Socket.io server
                                              └─ Redis adapter when `REDIS_URL` is available
```

The HTTP server and Socket.io server share one Node process, created in `backend/src/server.ts`. The SPA is separately built and deployed; its Vite configuration is in `frontend/vite.config.ts` and its Vercel configuration is in `frontend/vercel.json`.

## Frontend composition

`frontend/src/main.tsx` mounts `<App />`, initializes browser error handlers, and imports global design tokens. `frontend/src/app/app.tsx` supplies, in order:

1. `ClerkProvider` only when a public Clerk key is configured;
2. `QueryClientProvider` for TanStack Query;
3. an application error boundary; and
4. an optional development-only Mesurer overlay.

`frontend/src/app/router.tsx` uses `BrowserRouter`, lazy-loaded pages, and a single authenticated route layout. Public routes are the marketing, legal, and Clerk sign-in/up pages. Protected routes render `ProtectedRoute` and then `AppShell`; the app areas include dashboard, workspaces, teams/members, settings/billing, chat, HR, leads, and KB.

`frontend/src/components/layout/app-shell.tsx` is the authenticated shell. It starts workspace/member queries and the `ChatRealtimeBridge`, renders workspace navigation and sidebar, then places each page in an `Outlet`. Route pages orchestrate domain components; domain hooks do data access; domain Zustand stores keep local cross-component state such as the active workspace, active channel, or UI chrome state.

### Browser-to-API data flow

```text
Page/component
  → domain hook (for example `use-chat.ts` or `use-leads.ts`)
  → `useWorkspaceApi()`
  → `apiFetch()` in `frontend/src/lib/api-client.ts`
  → REST endpoint
  → React Query cache update or invalidation
  → component re-render
```

`useWorkspaceApi()` obtains the Clerk token and the persisted active workspace ID from `workspace-store.ts`, then adds both to requests. Unscoped workspace discovery/creation goes through `use-workspaces.ts` and only sends the token. `api-client.ts` expects the `{ success, data, meta? }` response envelope and exposes a typed `ApiClientError`; it also opens the billing upgrade prompt for quota errors.

The frontend contains duplicated contract modules under `frontend/src/shared/` (types, constants, Zod schemas) instead of importing a published shared package. The backend maintains its own mirrored copy at `backend/src/shared/`; changes must be synchronized manually.

## HTTP API composition

`backend/src/app.ts` creates Express and applies middleware in this actual order:

1. proxy trust, Helmet, CORS;
2. API rate limiting;
3. raw parsing for local upload `PUT`s and JSON parsing (also captures raw request bytes);
4. Pino HTTP logging;
5. `/health` and `/api/v1` routers;
6. not-found and global error middleware.

`backend/src/routes/index.ts` mounts routers beneath `/api/v1`: health, Clerk webhook auth, workspaces, organisation (teams, roles, members), chat (channels/messages/uploads), HR (leaves, holidays, attendance, payroll, reviews, onboarding), leads, pages, dashboard, notifications, calendar integrations, billing, feedback, and generated API docs.

Most domain routers follow this pipeline:

```text
route declaration
  → Clerk `requireAuth`
  → `requireTenant` (membership + active workspace)
  → permission and plan-quota middleware as applicable
  → Zod request validation
  → async controller
  → service
  → Prisma / external integration
  → `{ success: true, data }` response
```

The exceptions are deliberate boundary endpoints: health/docs, Clerk webhooks, Stripe webhooks, the Google callback, and signed/local upload operations. See the relevant router files, especially `backend/src/routes/auth.ts`, `billing.ts`, `integrations.ts`, and `uploads.ts`.

Controllers in `backend/src/controllers/` are intentionally thin: they pull `auth` or `tenant` context out of `backend/src/lib/request-context.ts`, cast already-validated input, call a service, and use `sendSuccess`. Services in `backend/src/services/` own domain workflows, permissions beyond route-level checks, database calls, mapping to DTOs, integrations, and domain notifications.

## Identity, tenancy, and authorization

`backend/src/middleware/auth.ts` validates a Clerk bearer token via `backend/src/lib/clerk.ts`, finds or provisionally creates the local `User`, and attaches its ID, Clerk ID, and email to request context.

`backend/src/middleware/tenant.ts` requires a UUID `x-workspace-id`, verifies a non-deleted membership and role, then stores `workspaceId`, `memberId`, `roleId`, and parsed permissions in request context. `requirePermission` and `requireAnyPermission` consume that context in `backend/src/middleware/permissions.ts`.

Services conventionally accept `workspaceId` and scope queries explicitly. The tenant middleware also creates an extended Prisma client that can add `workspaceId`/soft-delete filters (`createTenantPrisma` in `backend/src/lib/prisma.ts`), but production service code currently does not retrieve it with `getRequestDb`. Therefore the operational guard is membership checks plus explicit service query scoping, not an automatically used Prisma request client.

Workspace creation is a transactional bootstrap in `backend/src/services/workspace.service.ts`: it creates the workspace, system roles, creator membership, root `General` team, `general` channel, and default leave types. The workspace list/create routes are authenticated but intentionally not tenant-scoped; current-workspace mutations are tenant-scoped.

## Persistence model

`backend/prisma/schema.prisma` defines 38 models. `Workspace` is the tenancy root; `User` is global and joins a workspace through `Member`. Nearly every business table has `workspaceId`, and critical records use `deletedAt` soft deletion.

Major relationship clusters are:

- Organisation: `Workspace` → `Role`, `Member`, nested `Team`, `TeamMember`, and `WorkspaceInvite`.
- Chat: `Channel`, `ChannelMember`, threaded `Message`, and `MessageReaction`.
- HR: `LeaveType`, `LeaveBalance`, `LeaveRequest`, `Holiday`, `Attendance`, `Payroll`, `ReviewCycle`, `Review`, `OnboardingChecklist`, and `ChecklistItem`.
- CRM: `PipelineStage`, `CustomField`, `LeadScoringRule`, `Lead`, and `LeadActivity`.
- Knowledge base: `Template`, `Page`, `PageVersion`, and `Comment`.
- Platform: `Notification`, preferences, push subscriptions, Google Calendar connections, plan/subscription, and feedback.

The schema uses UUID primary keys, relational foreign keys, database indexes, JSON fields for selected flexible content/metadata, and Prisma migrations under `backend/prisma/migrations/`.

## Real-time, asynchronous, and integration flows

### Chat and presence

`ChatRealtimeBridge` is mounted from the authenticated shell and invokes `useChatSocket`. It uses a singleton Socket.io client from `frontend/src/lib/socket-client.ts`, authenticates with a Clerk token, joins the active workspace/channel, and reconciles incoming events into the TanStack Query cache and the chat Zustand store.

`backend/src/socket/index.ts` authenticates socket handshakes with Clerk and handles workspace/channel join/leave, typing, and in-memory presence tracking. It authorizes membership before joining rooms. `backend/src/services/message.service.ts` persists chat mutations and emits `message:new`, `message:update`, `message:delete`, and reaction events using `backend/src/socket/emitter.ts`. With Redis configured, Socket.io uses the Redis adapter; otherwise the process uses its in-memory adapter.

### Notifications and jobs

Domain services call `dispatchMemberNotification` or its safe batch wrapper in `backend/src/services/notifications.service.ts`. This can persist an in-app notification, emit it to the user's socket room, send a Web Push notification, and enqueue/send an email based on per-member preferences. `backend/src/jobs/email-queue.ts` uses BullMQ with Redis when available and falls back to direct email sending otherwise. The worker starts and stops with `backend/src/server.ts`.

### File uploads

Chat and KB upload flows request a scoped presigned URL from `backend/src/services/upload.service.ts`, then upload directly. If AWS credentials and a bucket are configured, the service returns an S3 PUT URL. In non-production without S3 it returns a short-lived, HMAC-protected local-upload URL and a signed local-read URL; production rejects unconfigured object storage.

### Other external boundaries

Billing services invoke Stripe checkout/customer portal and handle Stripe webhooks. Google Calendar uses OAuth state/callback routes and stores connections in the database. The backend also contains Resend-compatible email rendering/sending, VAPID Web Push, Sentry-compatible monitoring, and Clerk/Svix webhook handling.

## Dashboard and cache path

Dashboard routes call dashboard services that choose a data scope from permissions, aggregate across HR/leads/chat/workspace data, and can cache results. `backend/src/services/dashboard-cache.service.ts` uses workspace-, actor-, date-range-, and permission-specific Redis keys; cache failures degrade to direct queries.

## Deployment and process boundary

Local infrastructure is defined in `docker-compose.yml` (PostgreSQL 16 and Redis 7). The backend has a `Dockerfile` and `railway.toml`; the frontend has `vercel.json`. They use independent `package.json`, lockfile, and workspace configuration files, so installs, builds, checks, and deployments run per application.

The repository root presently has no `.git` directory, so it is a working source export rather than an initialized Git checkout. This affects commit-based workflows but not the running architecture.
