# Architecture — TeamForge

## App Flow

```
Landing Page → Sign Up / Sign In (Clerk)
    → Create Workspace (first-time) / Select Workspace
        → Dashboard (role-based home)
            ├── Chat → Channels / DMs / Threads
            ├── Teams → Hierarchy Tree → Team Settings
            ├── HR Portal → Leave / Attendance / Payroll / Reviews
            ├── Leads → Kanban Pipeline → Lead Detail
            ├── Knowledge Base → Pages / Announcements
            ├── Notifications → Center / Settings
            └── Settings → Workspace / Roles / Billing / Integrations
```

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client (SPA)                         │
│              React + Vite + TypeScript                      │
│          Tailwind v4 + shadcn/ui + React Router             │
└──────────────┬──────────────────────┬───────────────────────┘
               │ REST API (HTTP)      │ WebSocket (Socket.io)
               ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Server (Express)                      │
│              Node.js + TypeScript + Prisma                  │
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │
│  │  Auth    │ │  Chat    │ │  HR      │ │  Leads/CRM    │  │
│  │ (Clerk) │ │ (Socket) │ │ Module   │ │  Pipeline     │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │
│  │ Teams &  │ │Knowledge │ │Dashboard │ │ Notifications │  │
│  │  Roles   │ │  Base    │ │ & Stats  │ │   & Email     │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────────┘  │
└──────┬──────────────┬──────────────┬──────────────┬─────────┘
       │              │              │              │
       ▼              ▼              ▼              ▼
  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐
  │PostgreSQL│  │  Redis   │  │  AWS S3  │  │   Resend     │
  │ (Prisma) │  │ (Cache,  │  │ (Files)  │  │  (Email)     │
  │          │  │ Sessions,│  │          │  │              │
  │          │  │ Pub/Sub) │  │          │  │              │
  └──────────┘  └──────────┘  └──────────┘  └──────────────┘
```

---

## Project Structure (Standalone Frontend & Backend)

```
teamforge/
├── frontend/                   # React + Vite SPA (standalone)
│   ├── public/
│   │   ├── favicon.svg         # Forged TF Keystone browser favicon
│   │   ├── diagrams/           # Archify interactive architecture flowchart
│   │   ├── fonts/              # Self-hosted Haskoy display font assets
│   │   └── previews/           # Live product showcase captures
│   ├── src/
│   │   ├── app/                # Route pages (React Router)
│   │   │   ├── auth/           # Sign-in, sign-up, protected routes
│   │   │   ├── billing/        # Pricing & subscription plans
│   │   │   ├── chat/           # Channels, DMs, threads
│   │   │   ├── dashboard/      # Role-based dashboard
│   │   │   ├── hr/             # Leave, attendance, payroll, reviews
│   │   │   ├── kb/             # Knowledge base, announcements
│   │   │   ├── leads/          # Kanban pipeline, analytics, lead detail
│   │   │   ├── marketing/      # Landing page, showcase, privacy, terms
│   │   │   ├── settings/       # Workspace, roles, notifications, billing
│   │   │   ├── teams/          # Team hierarchy, members, profiles
│   │   │   ├── workspaces/     # Workspace creation
│   │   │   └── router.tsx      # App routes & lazy bundles
│   │   ├── components/         # Modular UI components
│   │   │   ├── boardui/        # BoardUI / React Aria dashboard tables, filters & controls
│   │   │   ├── charts/         # Bklit chart cards & primitives/ registry modules
│   │   │   ├── motion/         # React Bits animations/backgrounds & Lenis public scroll provider
│   │   │   ├── ui/             # Base shadcn/ui controls (Button, Card, Chip, Input, Modal, etc.)
│   │   │   ├── layout/         # AppShell, Sidebar, HeaderBar, WorkspaceBar
│   │   │   ├── billing/        # Pricing cards, upgrade modal, billing settings
│   │   │   ├── chat/           # MessageBubble, ChannelList, ThreadPanel
│   │   │   ├── dashboard/      # StatCard, Bklit chart cards, ActivityFeed
│   │   │   ├── hr/             # LeaveCard, AttendanceTable, Calendar
│   │   │   ├── kb/             # Editor, PageTree, VersionDiff
│   │   │   ├── leads/          # KanbanBoard, LeadCard, PipelineAnalyticsView
│   │   │   ├── notifications/  # NotificationCenter, settings, Google Calendar card
│   │   │   ├── roles/          # Role editor modal & permission matrix
│   │   │   └── teams/          # TeamTreeNav, invite & team modals
│   │   ├── hooks/              # Custom React hooks
│   │   ├── lib/                # API client, Query client, Socket client, telemetry
│   │   ├── shared/             # Inlined types, constants, Zod validators
│   │   ├── stores/             # Zustand stores (auth, billing, chat, dashboard, kb, leads, ui, workspace)
│   │   ├── styles/             # Tailwind v4 tokens & CSS (`tokens.css`, `index.css`)
│   │   ├── constants/          # Static content, enums, config
│   │   └── utils/              # Single canonical utilities (`cn`, formatters)
│   ├── components.json         # shadcn/ui + @bklit + @react-bits registries
│   ├── index.html
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── pnpm-workspace.yaml
│   ├── eslint.config.js
│   ├── vite.config.ts
│   ├── vitest.config.ts
│   ├── vercel.json
│   └── tsconfig.json
│
├── backend/                    # Express API server (standalone)
│   ├── src/
│   │   ├── server.ts           # Express app bootstrap + Socket.io
│   │   ├── app.ts              # Express app factory
│   │   ├── routes/             # Route handlers
│   │   │   ├── auth.ts
│   │   │   ├── workspaces.ts
│   │   │   ├── teams.ts
│   │   │   ├── channels.ts
│   │   │   ├── messages.ts
│   │   │   ├── members.ts
│   │   │   ├── roles.ts
│   │   │   ├── leaves.ts
│   │   │   ├── attendance.ts
│   │   │   ├── payroll.ts
│   │   │   ├── reviews.ts
│   │   │   ├── leads.ts
│   │   │   ├── pages.ts        # Knowledge base
│   │   │   ├── notifications.ts
│   │   │   ├── dashboard.ts
│   │   │   └── billing.ts
│   │   ├── controllers/        # HTTP controllers
│   │   ├── middleware/         # Auth, tenant, permissions, error
│   │   │   ├── auth.ts         # Clerk JWT verification
│   │   │   ├── tenant.ts       # workspace_id extraction
│   │   │   ├── permissions.ts  # Role-based access control
│   │   │   ├── validate.ts     # Zod request validation
│   │   │   └── error.ts        # Global error handler
│   │   ├── services/           # Business logic layer
│   │   ├── shared/             # Inlined types, constants, Zod validators
│   │   ├── socket/             # Socket.io event handlers
│   │   │   ├── index.ts
│   │   │   ├── chat.ts
│   │   │   └── notifications.ts
│   │   ├── lib/                # Logger, Prisma client, request context
│   │   ├── utils/              # Helpers, validators
│   │   └── config/             # Environment config
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   ├── seed.ts             # Baseline workspace & plan seed
│   │   ├── seed-company.ts     # Full Acme Cloud HQ multi-department demo seed
│   │   └── migrations/
│   ├── Dockerfile
│   ├── railway.toml
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── pnpm-workspace.yaml
│   ├── eslint.config.js
│   ├── vitest.config.ts
│   ├── tsconfig.json
│   └── tsconfig.build.json
│
├── .github/workflows/ci.yml    # Independent CI jobs for frontend/ & backend/
├── docker-compose.yml          # Local dev: Postgres + Redis
└── README.md
```

---

## Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend framework | React 19 + Vite 6 | Fast dev, SPA flexibility, large ecosystem |
| Language | TypeScript 5.x | End-to-end type safety |
| Routing (FE) | React Router v7 | File-based optional, mature SPA router |
| State management | Zustand | Lightweight, no boilerplate, good for real-time |
| Styling | Tailwind CSS v4 + shadcn/ui | Utility-first, accessible component primitives |
| Backend framework | Express.js (Node.js) | Mature, flexible, huge middleware ecosystem |
| ORM | Prisma | Type-safe queries, migrations, great DX |
| Database | PostgreSQL 16 | Reliable, JSONB for custom fields, full-text search |
| Real-time | Socket.io | Easiest WS abstraction, Redis adapter for scaling |
| Auth | Clerk | Managed auth, JWT verification, user management |
| File storage | AWS S3 | Durable, scalable, pre-signed URLs for uploads |
| Cache / Pub-Sub | Redis (via ioredis) | Sessions, Socket.io adapter, caching |
| Email | Resend | Simple API, React Email templates |
| Billing | Stripe | Industry standard, subscription management |
| Package Manager | pnpm (standalone) | Independent lockfiles and isolated installs for `frontend/` and `backend/` |
| Validation | Zod | Shared schemas between frontend and backend |
| Testing | Vitest (FE) + Vitest (BE) + Playwright (E2E) | Fast, TypeScript-native |
| CI/CD | GitHub Actions | Build, test, lint, deploy pipeline |
| Hosting (FE) | Vercel | Automatic deploys, edge CDN |
| Hosting (BE) | Railway / Render | Easy Node.js hosting with WebSocket support |
| Hosting (DB) | Neon / Supabase DB | Serverless Postgres, branching for preview |
| Hosting (Redis) | Upstash | Serverless Redis, pay-per-request |

---

## Multi-Tenancy Model

**Strategy:** Shared database with `workspace_id` column on every tenant-scoped table.

```
Every API request:
  1. Clerk JWT → extract userId
  2. Resolve workspace from URL param or header (x-workspace-id)
  3. Verify membership: userId ∈ workspace.members
  4. Inject workspace_id into all Prisma queries via middleware
```

**Prisma middleware** automatically appends `WHERE workspace_id = ?` to every query to prevent cross-tenant data leaks.

---

## Key Database Models (simplified)

```
Workspace        1 ──── * Member (userId + workspaceId + roleId)
Workspace        1 ──── * Team (parentTeamId for nesting)
Workspace        1 ──── * Channel (teamId optional, type: public/private/dm/group_dm)
Channel          1 ──── * Message (authorId, content, threadParentId)
Workspace        1 ──── * Role (name, permissions JSONB)
Workspace        1 ──── * LeaveType (name, defaultAllocation)
Member           1 ──── * LeaveBalance (leaveTypeId, allocated, used)
Member           1 ──── * LeaveRequest (type, startDate, endDate, status, approverId)
Workspace        1 ──── * Holiday (name, date, regional flag)
Member           1 ──── * Attendance (date, clockIn, clockOut)
Workspace        1 ──── * Lead (name, email, stageId, assigneeId, score)
Workspace        1 ──── * PipelineStage (name, order)
Lead             1 ──── * LeadActivity (type, note, createdBy)
Workspace        1 ──── * Page (title, content, status, authorId, teamId)
Page             1 ──── * PageVersion (content, editedBy)
Page             1 ──── * Comment (content, authorId)
Member           1 ──── * Notification (type, payload, read)
Workspace        1 ──── * Subscription (stripeCustomerId, plan, status)
```

---

## API Design (REST)

Base URL: `/api/v1`

| Module | Endpoints |
|---|---|
| Auth | `POST /auth/webhook` (Clerk webhook) |
| Workspaces | `POST /workspaces`, `GET /workspaces`, `PATCH /workspaces/:id`, `DELETE /workspaces/:id` |
| Members | `GET /members`, `POST /members/invite`, `PATCH /members/:id/role`, `DELETE /members/:id` |
| Teams | CRUD + `GET /teams/tree`, `POST /teams/:id/members` |
| Roles | CRUD + `GET /roles/:id/permissions` |
| Channels | CRUD + `GET /channels/:id/members`, `POST /channels/:id/join` |
| Messages | `GET /channels/:id/messages` (paginated), `POST`, `PATCH`, `DELETE`, `POST /:id/reactions` |
| Leaves | CRUD + `POST /leaves/:id/approve`, `POST /leaves/:id/reject`, `GET /leaves/balance` |
| Attendance | `POST /attendance/clock-in`, `POST /attendance/clock-out`, `GET /attendance` |
| Payroll | `GET /payroll/:memberId`, `PUT /payroll/:memberId` (admin) |
| Reviews | CRUD + `GET /reviews/cycles` |
| Leads | CRUD + `PATCH /leads/:id/stage`, `GET /leads/pipeline`, `POST /leads/import` |
| Pages | CRUD + `GET /pages/:id/versions`, `POST /pages/:id/comments`, `PATCH /pages/:id/publish` |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/widgets` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Billing | `POST /billing/checkout`, `GET /billing/subscription`, `POST /billing/portal` |

---

## Real-Time Architecture (Socket.io)

```
Client connects → authenticate with Clerk JWT
  → join rooms: workspace:{id}, channel:{id}, user:{userId}

Events:
  message:new       → broadcast to channel:{channelId}
  message:update    → broadcast to channel:{channelId}
  message:delete    → broadcast to channel:{channelId}
  typing:start      → broadcast to channel:{channelId}
  typing:stop       → broadcast to channel:{channelId}
  notification:new  → emit to user:{userId}
  presence:update   → broadcast to workspace:{id}
```

**Scaling:** Redis adapter (`@socket.io/redis-adapter`) for horizontal scaling across multiple server instances.

---

## Security

- **Auth:** Clerk JWT verification on every API request
- **Tenant isolation:** Prisma middleware enforces `workspace_id` scoping
- **RBAC:** Permission checks in middleware before route handlers
- **Input validation:** Zod schemas on all request bodies
- **File uploads:** Pre-signed S3 URLs (never pass through server)
- **Rate limiting:** Express rate-limit middleware per IP and per user
- **CORS:** Strict origin whitelisting
- **Helmet:** Security headers via helmet middleware
- **SQL injection:** Prisma parameterized queries (no raw SQL)

---

## v2 Target Architecture — Self-Hosted VPC + MCP AI Connector

TeamForge evolves from SaaS-only v1 dependencies (Clerk auth, Stripe billing enforcement, single-process BullMQ workers, local disk/AWS-only S3) to a single self-hostable VPC architecture supporting both **Docker Compose** and **Kubernetes Helm** with zero mandatory external SaaS accounts.

### Target Deployment & Request Topology

```mermaid
flowchart LR
    Web["React 19 SPA (OIDC PKCE + /api/v1/config)"] -->|"HTTPS / WSS"| Edge["Caddy TLS Gateway / K8s Ingress"]
    CloudAI["Claude / ChatGPT Remote"] -->|"Streamable HTTP /mcp + OAuth"| Edge
    Bridge["@teamforge/mcp-bridge (stdio + OS Keychain)"] -->|"HTTPS /mcp + OAuth"| Edge

    Edge -->|"/"| FE["Static Web Container"]
    Edge -->|"/auth/*"| KC["Keycloak (OIDC, PKCE, MFA, RFC 8707)"]
    Edge -->|"/api/*, /socket.io/*, /mcp"| API["Express + Socket.io API Replicas"]

    API -->|"ActorContext + Scoped Services"| PG["PostgreSQL 16 (Source of Truth + FTS + Outbox)"]
    API -->|"Presence, Rate Limits, Adapter"| Redis["Redis 7"]
    API -->|"Jobs & Outbox"| Worker["Separate BullMQ Worker Process"]
    Worker --> PG
    Worker --> Redis
    API -->|"S3 Presign & Auth Download"| Garage["Garage S3 (or Custom S3)"]
    Worker -->|"Slack Files & Assets"| Garage
```

### Core v2 Architectural Upgrades

1. **Unified Authorization (`ActorContext` + Service Layer):**
   - `ActorContext` (`source: 'http' | 'mcp' | 'worker' | 'system'`, `userId`, `workspaceId`, `memberId`, `roleId`, `permissions`, optional `mcp: { clientId, grantId, scopes }`) replaces middleware-only authorization.
   - Domain services assert permissions, private-channel access, and same-workspace relation ownership inside transactions (`$transaction` propagation in `prisma.ts`) and record immutable `AuditEvent` rows.
2. **Independent Identity (Keycloak + `AuthIdentity`):**
   - Bundled **Keycloak** handles sign-in, passwords, TOTP/WebAuthn MFA, and OAuth2/PKCE (for both SPA and MCP connectors).
   - `AuthIdentity (issuer, subject -> userId)` and single-use `ActivationToken` links replace runtime Clerk & `svix` webhook dependencies while preserving `User.id`, `Member.id`, and `Workspace.id` UUIDs cleanly (no silent email auto-linking).
   - `GET /api/v1/config` exposes public browser-safe runtime settings (`deploymentMode`, OIDC `issuer`/`clientId`, feature flags, MCP resource URL).
3. **Standalone Runtime (`worker.ts`, Garage S3, Caddy, Self-Hosted Mode):**
   - Background workers (`email`, `slack-import`, `outbox`) run separately from stateless HTTP/Socket API replicas via `backend/src/worker.ts`.
   - **Garage** provides bundled private S3-compatible storage alongside configurable custom `S3_ENDPOINT` / `S3_FORCE_PATH_STYLE`; `StoredFile` enforces authorization on downloads.
   - `DEPLOYMENT_MODE=self_hosted` disables Stripe checkout/quotas (`checkPlanQuota` bypass) and shows *"Self-Hosted Enterprise (No Quotas)"*.
4. **Chat Scale & Resumable Slack Migration:**
   - Redis-backed presence replaces in-memory `PresenceTracker`, `clientMessageId` prevents duplicate sends on retry, and PostgreSQL GIN `tsvector` indexes power chat/wiki search.
   - Slack ZIP importer (`ImportJob`, `ImportMapping`) validates archives against path traversal/zip-bombs, preserves historical timestamps/threads/reactions, creates unmapped authors as inactive identities (`pending_activation`), and tracks inaccessible external file links transparently.
5. **MCP Server (`/mcp`) & Human-Approved Actions (`ActionProposal`):**
   - Streamable HTTP `/mcp` (`@modelcontextprotocol/sdk`) + `.well-known/oauth-protected-resource` + `@teamforge/mcp-bridge` local stdio CLI.
   - Every MCP call enforces effective scopes (`Current RBAC Permissions ∩ AiGrant Scopes ∩ WorkspaceAiPolicy`) and requires dual opt-in (`WorkspaceAiPolicy` + `HrAiConsent`) for payroll/reviews (anonymous review reviewers remain masked).
   - Mutations are restricted to typed `ActionProposal` records (`15m` expiry, optimistic target `version` check, browser-session-only approval endpoints, atomic `AuditEvent` + `OutboxEvent` commit).
