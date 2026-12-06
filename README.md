<div align="center">
  <img src="./frontend/public/favicon.svg" alt="TeamForge Logo" width="72" height="72" />
  <h1>TeamForge</h1>
  <p>
    <strong>One unified, multi-tenant workspace for Team Chat, HR Portal, CRM Leads Pipeline, Knowledge Base, and Executive Analytics — evolving into a zero-SaaS self-hosted VPC platform with an MCP AI Connector.</strong>
  </p>
  <p>
    <a href="#what-teamforge-replaces">Overview</a> ·
    <a href="#whats-built-today-v1-platform">v1 Features</a> ·
    <a href="#what-were-building-next-v2-self-hosted--ai-connector">v2 Roadmap</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#quick-start-local-development">Quick Start</a> ·
    <a href="#verification--quality-gates">Testing</a>
  </p>
</div>

---

## Why TeamForge?

Growing companies typically stitch together **five separate subscriptions** — Slack for messaging, BambooHR for leaves/attendance, Pipedrive or HubSpot for deals, Notion for internal docs, and BI add-ons for reporting. Context fragments across tabs, permissions drift across vendors, and per-seat pricing multiplies rapidly.

**TeamForge solves this by unifying all five operational suites around one workspace record, one PostgreSQL tenant isolation boundary (`workspace_id`), and one granular RBAC permission matrix.**

### What TeamForge Replaces

| TeamForge Module | Replaces | Core Capabilities |
|---|---|---|
| **Real-Time Team Chat** | Slack / Microsoft Teams | Public & private channels, 1:1 & group DMs, threaded replies, `@mentions`, emoji reactions, pinning, unread counters, file uploads, full-text search |
| **HR Portal** | BambooHR / Keka | Leave types & business-day balances, manager approval queues, regional holiday calendar, clock-in/out attendance, read-only payroll statements, 360° performance reviews, onboarding checklists |
| **CRM Leads Pipeline** | Pipedrive / HubSpot Lite | Drag-and-drop Kanban board, custom fields, weighted lead scoring rules, stage dwell metrics, activity timeline, CSV import/export, conversion funnel analytics |
| **Knowledge Base / Wiki** | Notion / Confluence | Tiptap v3 Rich Text & Raw Markdown editor, team vs workspace scoping, Draft → In Review → Published approvals, version line diffs & restore, comments, templates, pinned announcements |
| **Executive Dashboard** | Custom BI Tools | Role-scoped views (`All` / `Team` / `Personal`), 7 configurable analytics widgets, Recharts visualizations, 5-minute Redis caching, date-range filtering |

---

## Product Previews

<div align="center">
  <img src="./frontend/public/previews/dashboard.png" alt="TeamForge Executive Dashboard" width="100%" />
</div>

<details>
<summary><strong>Explore more workspace screenshots (Team Chat, HR Portal, CRM Pipeline, Knowledge Base)</strong></summary>

<br />

| Team Chat | HR Portal |
|---|---|
| <img src="./frontend/public/previews/chat.png" alt="TeamForge Real-Time Chat" width="100%" /> | <img src="./frontend/public/previews/hr.png" alt="TeamForge HR Portal" width="100%" /> |

| CRM Leads Kanban | Knowledge Base Wiki |
|---|---|
| <img src="./frontend/public/previews/leads.png" alt="TeamForge CRM Pipeline" width="100%" /> | <img src="./frontend/public/previews/kb.png" alt="TeamForge Knowledge Base" width="100%" /> |

</details>

---

## What's Built Today (`v1` Platform)

The `v1` platform in this repository is feature-complete across backend APIs, real-time sockets, React UI, automated test suites, and seed tooling:

### 1. Multi-Tenant Isolation & Hierarchical RBAC
- Logical multi-tenancy enforced via PostgreSQL foreign keys and Prisma query scoping extensions (`backend/src/lib/prisma.ts`) across tenant-scoped models.
- Unlimited hierarchical teams (**Company → Department → Team → Sub-team**) with cycle detection and collapsible sidebar navigation.
- 5 system roles (**Super Admin**, **Admin**, **Manager**, **Member**, **Viewer**) plus custom role builder backed by **26+ granular permission keys**.

### 2. Five Integrated Operational Modules
- **Chat & Presence:** Socket.io backed by `@socket.io/redis-adapter`, virtualized channel timelines (`@tanstack/react-virtual`), markdown composer with `@mention` autocomplete, S3 presigned uploads with HMAC-signed local dev fallback.
- **Complete HR Suite:** Business-day leave balance calculations excluding weekends/holidays, overlap checks, self vs manager vs HR scopes, anonymized 360° peer review identity masking, server-computed payroll `netPay`, and onboarding template cloning.
- **CRM Leads & Scoring:** Automated rule-based scoring + manual score overrides, historical stage dwell tracking, formula-safe RFC-4180 CSV exports, and stage funnel charts.
- **Knowledge Base Governance:** Server-side HTML sanitization (`isomorphic-dompurify`), version snapshots with diff view, and expiring workspace/team pinned announcement banners.
- **Notifications, Integrations & Billing:** In-app notification bell, per-event × channel preferences, React Email templates processed via BullMQ, browser Web Push (VAPID), Google Calendar OAuth2 sync (plus `.ics` export fallback), flat per-workspace Stripe tiers (`Free` / `Pro` / `Enterprise`), `402` quota enforcement middleware, OpenAPI 3.1 JSON + explorer (`/api/v1/docs`), and in-app feedback collection.

---

## What We're Building Next (`v2`: Self-Hosted + AI Connector)

> Full specifications live in [PRD.md](./PRD.md), [Architecture.md](./Architecture.md), and the sequential 9-phase delivery plan in [Phases.md](./Phases.md).

We are evolving TeamForge so organizations can deploy it inside their **own VPC** (via Docker Compose or Kubernetes Helm) with **zero mandatory third-party SaaS accounts**, migrate historical workspace history from Slack, and connect MCP-compatible AI assistants (**Claude**, **ChatGPT**, **Cursor**, **VS Code**) safely under human approval.

### Core `v2` Pillars

1. **Zero-SaaS Bundled Infrastructure (`Docker Compose` + `Kubernetes Helm`)**
   - **Authentication (`Keycloak`):** Replace external Clerk runtime dependencies with bundled Keycloak OIDC PKCE + TOTP/WebAuthn MFA, provider-independent `AuthIdentity`, and single-use admin activation links (preserving all existing UUIDs cleanly without silent email auto-linking).
   - **Private Object Storage (`Garage S3`):** Bundle Garage for S3-compatible file storage (alongside configurable custom S3 endpoints), eliminating any mandatory AWS account.
   - **TLS Gateway & Dedicated Workers:** Front Docker Compose with **Caddy** automatic HTTPS, split BullMQ queues into a separate worker runtime (`worker.ts`), and disable Stripe quota gates cleanly in `self_hosted` mode.
2. **Slack ZIP Migration Wizard**
   - Admin wizard (`Upload → Inspect → Map Users & Channels → Preview → Resumable Worker Import → Audit Report`).
   - Safe archive scanning, zero-duplicate repeatable imports (`ImportJob` / `ImportMapping`), preserved timestamps/threads/reactions/private channels, inactive `pending_activation` imported users until explicitly activated, and transparent reporting of unavailable external file links.
3. **OAuth-Protected MCP AI Connector (`/mcp` + `@teamforge/mcp-bridge`)**
   - Standards-based Streamable HTTP `/mcp` endpoint protected by OAuth 2.1 + PKCE + RFC 8707 Resource Indicators (`aud`-validated tokens) for remote cloud connectors (**Claude**, **ChatGPT**), plus a local `@teamforge/mcp-bridge` stdio CLI storing user-bound tokens in the OS credential store (**Claude Desktop**, **Cursor**, **VS Code**).
   - Effective access is always `Current RBAC Permissions ∩ AiGrant Scopes ∩ Workspace Policy`. Sensitive HR modules (Payroll & Individual Reviews) require **dual opt-in** (workspace admin enablement **and** individual user consent), while anonymous review reviewers stay masked permanently.
4. **Human-Approved AI Actions (`ActionProposal` + `AuditEvent` + Transactional Outbox)**
   - **AI never executes unconfirmed writes.** MCP tools create typed `ActionProposal` records (`15`-minute TTL, optimistic target `version` guard, idempotency key) for leave approval/rejection, onboarding tasks, chat messages/replies, CRM leads CRUD/stage moves, and KB drafts.
   - Proposals can only be approved inside the initiating user's authenticated TeamForge web UI, rejecting stale records cleanly and committing mutations + `AuditEvent` + `OutboxEvent` atomically. *(Destructive admin actions like payroll edits, member removal, role changes, billing edits, and workspace deletion remain excluded.)*

---

## Architecture

### System Topology (`v2` Self-Hosted Target Architecture)

```mermaid
flowchart LR
    Web["React 19 SPA (OIDC PKCE + Runtime Config)"] -->|"HTTPS / WSS"| Edge["Caddy TLS Gateway / K8s Ingress"]
    CloudAI["Claude / ChatGPT Remote"] -->|"Streamable HTTP /mcp + OAuth"| Edge
    Bridge["@teamforge/mcp-bridge (stdio + OS Keychain)"] -->|"HTTPS /mcp + OAuth"| Edge

    Edge -->|"/"| FE["Static Web App"]
    Edge -->|"/auth/*"| KC["Keycloak (OIDC, PKCE, MFA, RFC 8707)"]
    Edge -->|"/api/*, /socket.io/*, /mcp"| API["Express + Socket.io API Replicas"]

    API -->|"ActorContext + Scoped Services"| PG["PostgreSQL 16 (Source of Truth + FTS + Outbox)"]
    API -->|"Presence, Rate Limits, Adapter"| Redis["Redis 7"]
    API -->|"Jobs & Outbox"| Worker["Separate BullMQ Worker Process"]
    Worker --> PG
    Worker --> Redis
    API -->|"S3 Presign & Auth Download"| Garage["Garage S3 (or Custom S3)"]
    Worker -->|"Slack Assets"| Garage
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript 5.8 (strict), Vite 6, React Router v7, Tailwind CSS v4, shadcn/ui, TanStack Query v5, Zustand v5, Tiptap v3, Recharts v3 |
| **Backend** | Node.js `>= 22`, Express 4, TypeScript (NodeNext), Zod, Socket.io + Redis Adapter, BullMQ, Pino, Helmet |
| **Database & Cache** | PostgreSQL 16 (Prisma 6 ORM, `9` migrations), Redis 7 (`ioredis`) |
| **v1 Integrations** | Clerk (transitioning to Keycloak in v2), AWS S3 / local signed store (transitioning to Garage S3), Resend + React Email, Stripe, Google Calendar REST v3, Web Push VAPID, Sentry Envelope |
| **Testing & Tooling** | pnpm 12, Vitest, Supertest, Testing Library, Playwright, ESLint 9, Prettier |

### Repository Layout

```text
TeamForge/
├── frontend/                   # Standalone React + Vite SPA
│   ├── public/                 # Favicon, product previews, Haskoy font, Archify diagram
│   └── src/
│       ├── app/                # Feature pages (auth, marketing, dashboard, chat, hr, leads, kb, teams, settings, billing)
│       ├── components/         # UI primitives, Bklit charts, BoardUI tables, Kanban, Tiptap editor, brand logos
│       ├── hooks/              # TanStack Query + Socket.io hooks
│       ├── shared/             # Mirrored TypeScript contracts & Zod validators
│       └── stores/             # Zustand domain stores
├── backend/                    # Standalone Express + Prisma + Socket.io API
│   ├── prisma/
│   │   ├── schema.prisma       # 37 Prisma models (34 tenant-scoped)
│   │   ├── migrations/         # Applied PostgreSQL schema migrations
│   │   ├── seed.ts             # Baseline workspace & billing plans seed
│   │   └── seed-company.ts     # Rich "Acme Cloud HQ" multi-department demo seed
│   ├── scripts/
│   │   └── load-test.ts        # Concurrent API load benchmark tool
│   └── src/
│       ├── routes/ & controllers/
│       ├── services/           # Business logic & domain rules
│       ├── middleware/         # Auth, tenant resolution, RBAC, quota gate, rate limits
│       ├── shared/             # Mirrored contracts synced with frontend/src/shared/
│       ├── socket/             # Socket.io rooms, chat fanout & Redis adapter
│       └── jobs/               # BullMQ async queues
├── docs/                       # Security checklist, API & bundle notes, Production runbook
├── scripts/                    # Database backup scripts & shared-contract parity checker
├── docker-compose.yml          # Local PostgreSQL 16 & Redis 7 stack
├── PRD.md                      # Product requirements (v1 + v2)
├── Architecture.md             # System & database architecture (v1 + v2 target)
├── Phases.md                   # Completed v1 phases & gated v2 Phase 0-9 roadmap
└── Memory.md                   # Architectural decisions & progress log
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `>= 22.0.0`
- **pnpm** `>= 12.0.0`
- **Docker Desktop** (for local PostgreSQL 16 and Redis 7)

### 1. Start PostgreSQL & Redis
```bash
docker compose up -d
```

### 2. Configure, Migrate, Seed & Run Backend (`backend/`)
```bash
cd backend
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:migrate
```
Add your Clerk keys (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) in `backend/.env` for v1 local auth, then choose either seed:

```bash
# Option A: Minimal baseline workspace + plans
pnpm db:seed

# Option B: Full multi-department demo company ("Acme Cloud HQ" across Chat, HR, CRM, KB & Dashboard)
pnpm seed:company
```
> **Dev tip:** Setting `AUTO_JOIN_DEMO_COMPANY=true` in `backend/.env` when `NODE_ENV=development` automatically attaches newly signed-in local Clerk test users to **Acme Cloud HQ** as `super_admin` so every module is populated right away.

Start the backend server:
```bash
pnpm dev
# API listening on http://localhost:4000
# Health check: GET http://localhost:4000/api/v1/health
# OpenAPI 3.1 UI: http://localhost:4000/api/v1/docs
```

### 3. Configure & Run Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env
# Set VITE_CLERK_PUBLISHABLE_KEY in frontend/.env
pnpm install
pnpm dev
# Web app listening on http://localhost:5173
```

---

## Verification & Quality Gates

Both `frontend/` and `backend/` maintain independent lockfiles, lint rules, builds, and test suites:

```bash
# Backend checks
pnpm --dir backend run format:check
pnpm --dir backend run lint
pnpm --dir backend run typecheck
pnpm --dir backend run build
pnpm --dir backend run test           # 28 test files / 144 Vitest unit & Supertest integration tests

# Frontend checks
pnpm --dir frontend run format:check
pnpm --dir frontend run lint
pnpm --dir frontend run typecheck
pnpm --dir frontend run build
pnpm --dir frontend run test          # 44 test files / 65 Vitest component & page tests

# Shared TypeScript contract parity between frontend/src/shared & backend/src/shared
node --test scripts/check-shared-contracts.test.mjs
node scripts/check-shared-contracts.mjs
```

---

## Documentation Index

| Document | Purpose |
|---|---|
| [PRD.md](./PRD.md) | Product requirements, target personas, MVP v1 scope, and v2 self-hosted + MCP outcomes |
| [Architecture.md](./Architecture.md) | Module design, PostgreSQL tenancy model, API map, Socket.io events, and v2 target architecture |
| [Phases.md](./Phases.md) | Completed v1 rollout (`Phase 0–10`) and gated v2 roadmap (`Phase 0–9`) |
| [Memory.md](./Memory.md) | Engineering decision log, blockers, lessons learned, and sprint progress |
| [Design.md](./Design.md) | UI visual palette, typography (`Haskoy` + `Inter`), and light-mode Swiss design system |
| [Rules.md](./Rules.md) | Strict TypeScript, React, Express, and database engineering standards |
| [docs/PRODUCTION_RUNBOOK.md](./docs/PRODUCTION_RUNBOOK.md) | Deployment, backup, environment checklist, and operational procedures |
| [docs/SECURITY_CHECKLIST.md](./docs/SECURITY_CHECKLIST.md) | OWASP Top 10 controls, tenant scoping, XSS sanitization, and verification notes |
