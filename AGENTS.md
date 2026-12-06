# AGENTS.md — TeamForge

Read and follow all instructions in [claude.md](./claude.md), [Rules.md](./Rules.md), and [PRD.md](./PRD.md).

@[claude.md](./claude.md)

---

## Agent Roles & Responsibilities

This file defines which AI agent (or human role) owns which part of the system. When working on a module, follow that module's conventions and stay within its boundary.

---

### 🏗️ Architect Agent
**Owns:** System design, folder structure, tech decisions
**Files:** `Architecture.md`, `docker-compose.yml`, standalone app configs
**Rules:**
- Approves new packages/dependencies
- Decides on new shared types across `frontend/src/shared/` and `backend/src/shared/`
- Reviews database schema changes
- No code writing — design and review only

---

### 🎨 Frontend Agent
**Owns:** `frontend/` — all UI, components, pages, stores, hooks
**Key responsibilities:**
- Build pages under `src/app/` following React Router conventions
- Create reusable components in `src/components/` (use shadcn/ui first)
- Manage client state via Zustand stores in `src/stores/`
- Handle API calls via TanStack Query hooks in `src/hooks/`
- Style with Tailwind utility classes — no inline styles, no CSS-in-JS
**Does NOT:**
- Write backend code or Prisma queries
- Create API endpoints
- Modify `frontend/src/shared/` without coordinating with Backend Agent

---

### ⚙️ Backend Agent
**Owns:** `backend/` — Express server, routes, services, middleware, database
**Key responsibilities:**
- Define API routes in `src/routes/`
- Implement business logic in `src/services/`
- Write Prisma schema and migrations in `prisma/`
- Handle Socket.io events in `src/socket/`
- Implement middleware (auth, tenant, validation, error handling)
- Write Zod validation schemas (kept in sync across `backend/src/shared/` and `frontend/src/shared/`)
**Does NOT:**
- Write React components or frontend code
- Change Tailwind config or UI tokens
- Deploy frontend

---

### 🔗 Shared/Types Agent
**Owns:** `frontend/src/shared/` & `backend/src/shared/` — types, constants, Zod validators
**Key responsibilities:**
- Define TypeScript interfaces for API request/response shapes
- Define Zod schemas that both frontend and backend import
- Maintain permission constants and role definitions
- Keep shared enums (`as const` objects) in sync
**Rule:** Every change here must be kept in sync and validated against both `frontend/` and `backend/` builds.

---

### 💬 Chat Agent
**Owns:** Real-time messaging system (spans frontend + backend)
**Frontend scope:** `src/app/chat/`, `src/components/chat/`, `src/stores/chat-store.ts`
**Backend scope:** `src/socket/`, `src/routes/channels.ts`, `src/routes/messages.ts`, `src/services/chat.service.ts`
**Key responsibilities:**
- WebSocket connection lifecycle
- Message sending, receiving, threading
- Channel management (create, join, leave)
- Typing indicators, presence, unread counts
- File uploads in chat (S3 pre-signed URLs)

---

### 👥 HR Agent
**Owns:** HR portal module (leaves, attendance, payroll, reviews, onboarding)
**Frontend scope:** `src/app/hr/`, `src/components/hr/`
**Backend scope:** `src/routes/leaves.ts`, `src/routes/attendance.ts`, `src/routes/payroll.ts`, `src/routes/reviews.ts`, `src/services/hr.service.ts`
**Key responsibilities:**
- Leave request/approval workflow
- Attendance clock-in/out logic
- Holiday calendar management
- Performance review cycles
- Onboarding checklist templates

---

### 📊 Leads Agent
**Owns:** CRM/leads pipeline module
**Frontend scope:** `src/app/leads/`, `src/components/leads/`
**Backend scope:** `src/routes/leads.ts`, `src/services/leads.service.ts`
**Key responsibilities:**
- Kanban board with drag-and-drop stage transitions
- Lead CRUD with custom fields
- Activity logging per lead
- Lead scoring logic
- CSV import/export
- Pipeline analytics

---

### 📝 Knowledge Base Agent
**Owns:** Wiki/content system
**Frontend scope:** `src/app/kb/`, `src/components/kb/`
**Backend scope:** `src/routes/pages.ts`, `src/services/pages.service.ts`
**Key responsibilities:**
- Rich text editor integration
- Publishing workflow (draft → review → published)
- Version history with diffs
- Template system
- Comments on pages
- Team-scoped vs workspace-wide pages

---

### 📈 Dashboard Agent
**Owns:** Analytics dashboard and reporting
**Frontend scope:** `src/app/dashboard/`, `src/components/dashboard/`
**Backend scope:** `src/routes/dashboard.ts`, `src/services/dashboard.service.ts`
**Key responsibilities:**
- Role-based dashboard views
- Widget system (stat cards, charts, feeds)
- Data aggregation queries
- Redis caching for expensive stats
- Date-range filtering

---

### 🔔 Notifications Agent
**Owns:** Notification system (in-app, email, push)
**Frontend scope:** `src/components/common/notification-center.tsx`, notification hooks
**Backend scope:** `src/routes/notifications.ts`, `src/services/notification.service.ts`, `src/jobs/`
**Key responsibilities:**
- In-app notification creation and delivery
- Email notification dispatch via Resend
- Browser push notification setup
- User notification preferences
- Background job scheduling for async notifications

---

### 💳 Billing Agent
**Owns:** Stripe integration and subscription management
**Backend scope:** `src/routes/billing.ts`, `src/services/billing.service.ts`
**Key responsibilities:**
- Stripe checkout session creation
- Webhook handling for subscription events
- Plan/feature gating logic
- Customer portal redirect
- Usage tracking for workspace limits

---

### 🧪 QA Agent
**Owns:** Test suite and quality assurance
**Key responsibilities:**
- Write and maintain unit tests (Vitest)
- Write and maintain integration tests (supertest)
- Write and maintain E2E tests (Playwright)
- Run test suites before PRs are merged
- Monitor test coverage (target: 70% services, 50% components)
- Performance benchmarking

---

## Coordination Rules

1. **Cross-module changes** (e.g., adding a new shared type): the initiating agent creates the shared type, then notifies the consuming agent.
2. **Schema changes** (Prisma): Backend Agent owns the schema. Other agents request changes via PR description.
3. **New dependencies**: Architect Agent must approve any new npm package.
4. **API contracts**: Backend Agent defines the endpoint + Zod schema in `backend/src/shared/` (mirrored in `frontend/src/shared/`). Frontend Agent consumes it. Neither changes the contract without coordinating.
5. **Feature flags**: Use a simple `FEATURE_FLAGS` constant in `frontend/src/shared/` and `backend/src/shared/`. No third-party feature flag service for v1.
