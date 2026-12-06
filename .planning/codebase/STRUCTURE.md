# Structure

## Repository layout

```text
.
├── frontend/                 React/Vite single-page application
├── backend/                  Express/Prisma/Socket.io API application
├── docker-compose.yml        Local PostgreSQL 16 and Redis 7
├── Architecture.md           Design/intended architecture reference
├── Design.md                 Product design tokens and UI guidance
├── PRD.md                    Product scope and launch criteria
├── Rules.md                  Engineering and security conventions
├── Phases.md                 Project phase planning/history
├── Memory.md                 Project working notes
├── docs/                     Supporting product/development documentation
└── .github/workflows/        CI configuration
```

The frontend and backend are deliberately independent Node projects. Each has its own `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, TypeScript/ESLint/Vitest settings, and `node_modules`. There is no root `package.json` coordinating them.

## Frontend: `frontend/`

| Location | Responsibility |
| --- | --- |
| `src/main.tsx` | Browser entry point; telemetry setup and React root mount. |
| `src/app/app.tsx` | Top-level provider composition (Clerk, React Query, error boundary). |
| `src/app/router.tsx` | Lazy-loaded route table and protected application boundary. |
| `src/app/auth/` | Sign-in/up pages and `ProtectedRoute`. |
| `src/app/marketing/` | Landing page, legal pages, showcase, navbar/footer. |
| `src/app/dashboard/`, `chat/`, `hr/`, `leads/`, `kb/` | Page-level composition for major product modules. |
| `src/app/teams/`, `workspaces/`, `settings/`, `billing/` | Organisation and platform page-level composition. |
| `src/components/layout/` | Authenticated application shell, header, sidebar, workspace switcher. |
| `src/components/ui/` | Local UI primitives, error boundary, feedback/onboarding/shortcuts controls. |
| `src/components/{chat,hr,leads,kb,dashboard,...}/` | Domain presentation and interaction components. |
| `src/components/charts/primitives/` | Low-level chart rendering utilities; substantially larger than ordinary domain components. |
| `src/hooks/` | TanStack Query reads/mutations and client behavior hooks, normally one domain per file. |
| `src/stores/` | Zustand stores: auth, billing, chat, dashboard, KB, leads, UI, and workspace state. |
| `src/lib/` | Fetch client, query client, Socket.io singleton, and telemetry. |
| `src/shared/` | Mirrored API contracts: types, constants, and Zod validators. |
| `src/constants/` | Client configuration and navigation/module constants. |
| `src/styles/` | Tailwind v4 stylesheet entry and design tokens. |
| `src/utils/` | `cn`, formatting helpers, and their barrel exports. |
| `src/test/setup.ts` | Vitest/browser-test setup. |
| `e2e/critical-flows.spec.ts` | Playwright critical-flow coverage. |

Frontend page files are intentionally thin compared with feature components. The primary client boundary is `src/hooks/use-workspace-api.ts`: it adds the Clerk token and active-workspace header to domain requests. Most UI features therefore span a page, components, hook(s), an optional Zustand store, and mirrored shared contracts.

## Backend: `backend/`

| Location | Responsibility |
| --- | --- |
| `src/server.ts` | Node process bootstrap, HTTP + Socket.io server, workers, graceful shutdown. |
| `src/app.ts` | Express factory and global middleware/error order. |
| `src/routes/` | One router per API area, route-level authentication, validation, permissions, and plan limits. |
| `src/controllers/` | HTTP orchestration: request context to service calls and response envelopes. |
| `src/services/` | Domain workflows, Prisma queries, mapping, external calls, cache invalidation, and notifications. |
| `src/middleware/` | Clerk auth, tenancy, RBAC, validation, rate limits, plan gate, and error handling. |
| `src/lib/` | Prisma/Redis/Clerk clients, request context, and monitoring helpers. |
| `src/socket/` | Socket.io initialization, room authorization/presence, and reusable emitters. |
| `src/shared/` | Mirrored API types, constants, and validators for backend use. |
| `src/config/` | Typed environment parsing and Pino configuration. |
| `src/jobs/` | BullMQ email notification queue/worker. |
| `src/emails/` | React Email components. |
| `src/docs/` | OpenAPI generation helpers. |
| `src/utils/` | Typed errors, success response helper, and async-handler wrapper. |
| `prisma/schema.prisma` | PostgreSQL schema and tenant-oriented models. |
| `prisma/migrations/` | Prisma migration history. |
| `prisma/seed.ts`, `seed-company.ts` | Local/demo data seeding. |
| `scripts/load-test.ts` | Load-test script. |
| `Dockerfile`, `railway.toml` | Container and Railway deployment setup. |

Routes use plural resource files and mostly match service names. For example `routes/leads.ts` calls controllers in `controllers/leads.controller.ts` and `controllers/leads-config.controller.ts`, which delegate to `services/leads.service.ts`, `pipeline-config.service.ts`, and `lead-scoring.service.ts`.

## Backend module map

| Area | Main paths |
| --- | --- |
| Identity/workspaces | `routes/auth.ts`, `routes/workspaces.ts`, `services/auth.service.ts`, `services/workspace.service.ts` |
| Organisation/RBAC | `routes/{teams,members,roles}.ts`, matching controllers/services, `middleware/permissions.ts` |
| Chat/realtime | `routes/{channels,messages,uploads}.ts`, `services/{channel,message,upload}.service.ts`, `socket/` |
| HR | `routes/{leaves,holidays,attendance,payroll,reviews,onboarding}.ts`, `services/hr.service.ts`, `attendance.service.ts`, `payroll.service.ts`, `reviews.service.ts`, `onboarding.service.ts` |
| CRM | `routes/leads.ts`, `services/leads.service.ts`, `pipeline-config.service.ts`, `lead-scoring.service.ts` |
| Knowledge base | `routes/pages.ts`, `services/pages.service.ts`, `kb-sanitizer.service.ts`, `kb-templates.service.ts` |
| Dashboard | `routes/dashboard.ts`, `services/dashboard.service.ts`, `dashboard-aggregators.service.ts`, `dashboard-cache.service.ts`, `dashboard-widgets.service.ts` |
| Notifications | `routes/notifications.ts`, `services/notifications.service.ts`, `web-push.service.ts`, `email.service.ts`, `jobs/email-queue.ts` |
| Billing | `routes/billing.ts`, `services/billing.service.ts`, `billing-helpers.ts`, `middleware/plan-gate.ts` |
| Calendar | `routes/integrations.ts`, `controllers/google-calendar.controller.ts`, `services/google-calendar.service.ts` |
| Platform | `routes/{health,feedback,docs}.ts`, `services/{health,feedback}.service.ts` |

## Contract layout

Each app has the same internal contract shape:

```text
src/shared/
├── constants/      permissions, roles, pagination, billing, feature flags, domain constants
├── types/          request/response DTOs and domain types
├── validators/     Zod schemas for body, query, and path validation
└── index.ts        public barrel export
```

These folders are not symlinked or package-imported; they are two manually maintained copies. Prefer importing from `@/shared` on the frontend and `../shared/index.js` from backend files rather than deep relative imports.

## Data and infrastructure structure

`docker-compose.yml` starts only infrastructure—`postgres` and `redis`—not either application. Both services have named local volumes and host ports 5432/6379.

Runtime configuration is isolated in each app's `.env`/`.env.example`. Backend configuration is parsed in `backend/src/config/env.ts`; it controls ports, CORS, database/Redis, Clerk, S3, Resend, Web Push, Google OAuth, Stripe, and monitoring. Frontend public configuration is consumed through `frontend/src/constants/config.ts` and Vite environment variables.

`backend/prisma/schema.prisma` is the only database schema authority. The frontend only knows database-backed records through its DTOs under `frontend/src/shared/types/`.

## Tests and generated/build output

- Frontend component, page, hook, store, and shared-contract tests live beside their subject or under `src/`; Playwright lives in `frontend/e2e/`.
- Backend tests live beside middleware/services/socket/app files. They include unit-style mocked service tests and Express application tests.
- `frontend/dist/` and `backend/dist/` are build output and should not be used as implementation sources.
- Root-level `dist/`, `src/`, `public/`, and `node_modules/` are present in this working tree but are not part of the documented TeamForge two-app structure. Project work should target `frontend/` and `backend/` unless a root file explicitly calls for it.

## Navigation from a feature request

To trace a feature end to end, start at the route/page, then follow its hook and API path:

```text
frontend/src/app/<area>/<page>.tsx
  → frontend/src/components/<area>/
  → frontend/src/hooks/use-<area>.ts
  → backend/src/routes/<area>.ts
  → backend/src/controllers/<area>.controller.ts
  → backend/src/services/<area>.service.ts
  → backend/prisma/schema.prisma
```

For cross-cutting behavior, check `frontend/src/lib/api-client.ts` and `use-workspace-api.ts` on the client; on the server check `backend/src/app.ts`, `middleware/auth.ts`, `middleware/tenant.ts`, `middleware/permissions.ts`, `lib/request-context.ts`, and `utils/error.ts`.
