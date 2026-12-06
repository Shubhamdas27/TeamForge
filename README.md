# TeamForge

Multi-tenant SaaS workspace unifying team communication, HR management, lead pipeline, and internal knowledge base.

## Repository Structure

TeamForge is organized into two completely standalone applications:

- `frontend/` — React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui SPA
- `backend/` — Express + TypeScript + Prisma + PostgreSQL + Socket.io + Clerk API
- `docker-compose.yml` — Local PostgreSQL 16 and Redis 7 services

## Prerequisites

- Node.js `>= 22`
- pnpm `>= 12`
- Docker Desktop (for local PostgreSQL 16 and Redis 7)

## Local Setup

1. Start PostgreSQL and Redis:
   ```bash
   docker compose up -d
   ```

2. Configure and start the backend (`backend/`):
   ```bash
   cd backend
   cp .env.example .env
   pnpm install
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   pnpm dev
   ```
   - API: `http://localhost:4000` (`GET /api/v1/health`)
   - Note: `DATABASE_URL` (via `backend/.env` or environment) is required before running `pnpm exec prisma validate`.

3. Configure and start the frontend (`frontend/`):
   ```bash
   cd frontend
   cp .env.example .env
   pnpm install
   pnpm dev
   ```
   - Web: `http://localhost:5173`

Fill in your Clerk keys (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` in `backend/.env` and `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env`).

## Verification Scripts

Run independently inside `frontend/` or `backend/`:

- `pnpm lint` — ESLint checks
- `pnpm typecheck` — Strict TypeScript checks (`tsc --noEmit`)
- `pnpm test` — Run Vitest unit/integration test suites
- `pnpm build` — Build production bundle
- `pnpm format:check` — Check formatting with Prettier
