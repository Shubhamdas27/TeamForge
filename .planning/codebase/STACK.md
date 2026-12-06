# Technology Stack

## At a glance

TeamForge is a TypeScript, multi-tenant SaaS split into two independently installable Node.js applications rather than a single workspace package:

- `frontend/` is a browser SPA.
- `backend/` is the REST/WebSocket API and background-worker process.
- `docker-compose.yml` supplies PostgreSQL and Redis for local development.

Both `frontend/package.json` and `backend/package.json` require Node.js 22+ and pnpm 12+. Both packages use ESM (`"type": "module"`) and TypeScript 5.8 with strict checking enabled by their respective `tsconfig.json` files.

## Frontend

| Concern | Technology | Evidence / role |
|---|---|---|
| Application runtime | React 19, React DOM 19, TypeScript | `frontend/package.json`; entry point is `frontend/src/main.tsx` |
| Build and dev server | Vite 6 with `@vitejs/plugin-react` | `frontend/vite.config.ts`, `frontend/package.json` |
| Routing | React Router 7 | `frontend/src/app/router.tsx`, `frontend/package.json` |
| Styling | Tailwind CSS 4 through the Vite plugin; `clsx` + `tailwind-merge` | `frontend/vite.config.ts`, `frontend/src/styles/`, `frontend/src/lib/utils.ts` |
| UI and icons | Local UI components plus Lucide React and React Aria Components | `frontend/src/components/`, `frontend/package.json` |
| Server state | TanStack React Query 5 | provider in `frontend/src/app/app.tsx`; query hooks under `frontend/src/hooks/` |
| Client state | Zustand 5 | domain stores under `frontend/src/stores/` |
| Authentication UI | Clerk React | `frontend/src/app/app.tsx`, protected routes and auth pages under `frontend/src/app/auth/` |
| Realtime client | Socket.IO Client 4 | `frontend/src/lib/socket-client.ts`, `frontend/src/hooks/use-chat-socket.ts` |
| Knowledge-base editor | Tiptap / ProseMirror extensions | `frontend/src/components/kb/`, `frontend/package.json` |
| Sanitizing HTML | DOMPurify | `frontend/src/components/kb/kb-utils.ts` |
| Visualization | D3 primitives plus local chart components | `frontend/src/components/charts/`, `frontend/package.json` |
| Motion / interaction | Framer Motion, Motion, Lenis, motion-primitives | `frontend/package.json`, `frontend/src/components/motion/` |
| Fonts / development overlay | Inter variable font and Mesurer | `frontend/src/main.tsx`, `frontend/src/app/app.tsx` |

The Vite alias `@` resolves to `frontend/src` and production builds explicitly split React, router, Clerk, data/realtime, UI, charts, editor, and utility dependencies into separate chunks (`frontend/vite.config.ts`).

`frontend/src/app/app.tsx` composes the global error boundary, React Query provider, router, optional Clerk provider, and a development-only Mesurer overlay. Browser configuration is read from `VITE_*` variables in `frontend/src/constants/config.ts`; default API and WebSocket origins are `http://localhost:4000`.

## Backend

| Concern | Technology | Evidence / role |
|---|---|---|
| Application runtime | Node.js 22, TypeScript, ESM | `backend/package.json`, `backend/src/server.ts` |
| HTTP framework | Express 4 | `backend/src/app.ts` |
| Database access | Prisma 6 and `@prisma/client` | schema at `backend/prisma/schema.prisma`; singleton in `backend/src/lib/prisma.ts` |
| Primary database | PostgreSQL 16 | `docker-compose.yml`, Prisma datasource configuration |
| Validation / contracts | Zod 3 and local shared type/validator modules | `backend/src/shared/`, `backend/src/middleware/validate.ts` |
| Realtime transport | Socket.IO 4 | `backend/src/socket/index.ts` |
| Cache / pub-sub / queue backing | Redis 7 through ioredis | `docker-compose.yml`, `backend/src/lib/redis.ts` |
| Background jobs | BullMQ | `backend/src/jobs/email-queue.ts`, started by `backend/src/server.ts` |
| Logging | Pino and pino-http | `backend/src/config/logger.ts`, `backend/src/app.ts` |
| HTTP hardening | Helmet, CORS, express-rate-limit | `backend/src/app.ts`, `backend/src/middleware/rate-limit.ts` |
| HTML sanitizing | isomorphic-dompurify | `backend/src/services/kb-sanitizer.service.ts` |
| Email rendering | React Email components/render | `backend/src/emails/`, `backend/src/services/email.service.ts` |

The executable bootstrap (`backend/src/server.ts`) creates one HTTP server shared by Express and Socket.IO, starts email workers, and closes Socket.IO, HTTP, BullMQ, Prisma, and Redis on shutdown. `backend/src/app.ts` applies security headers, CORS, rate limiting, raw upload handling, JSON parsing, request logging, versioned API routes, and final not-found/error handlers.

## Data model and tenancy foundation

Prisma owns the relational schema and migrations under `backend/prisma/`. The schema uses PostgreSQL and `prisma migrate` scripts (`backend/package.json`). `backend/src/lib/prisma.ts` creates a tenant-aware Prisma extension: it injects a `workspaceId` scope for listed tenant models and adds `deletedAt: null` to listed soft-deleted models. Services can call `createTenantPrisma(workspaceId)` rather than relying on an unscoped client.

## Configuration and deployment

- `backend/src/config/env.ts` loads `.env` outside tests and parses all server configuration with Zod. In production it requires database, Redis, and Clerk webhook/auth settings.
- `frontend/src/constants/config.ts` exposes browser-safe `VITE_*` settings only.
- `docker-compose.yml` defines local PostgreSQL 16 and Redis 7 volumes and health checks; it does not launch either application.
- `backend/Dockerfile` builds a production Node 22 Alpine API image, generates Prisma Client, and exposes port 4000.
- `backend/railway.toml` selects the Dockerfile, runs `prisma migrate deploy` before deployment, and health-checks `/api/v1/health`.
- The frontend has `frontend/vercel.json`, indicating a Vercel-oriented static SPA deployment configuration.

## Development, quality, and test tooling

Each app has independent scripts for development, build, lint, strict type-checking, Vitest tests, and Prettier checks (`frontend/package.json`, `backend/package.json`). The frontend additionally includes Testing Library, jsdom, and Playwright; browser scenarios live under `frontend/e2e/`. The backend uses Vitest plus Supertest and includes a dedicated `test:load` script (`backend/scripts/load-test.ts`).

## Important implementation distinction

Packages and environment placeholders are not proof that every capability is live in every deployment. The code deliberately makes several services optional (S3, Resend, VAPID web push, Google Calendar, Stripe, and Sentry), and supplies development or graceful-degradation paths. See `INTEGRATIONS.md` for the configured-versus-runtime behavior of each external dependency.
