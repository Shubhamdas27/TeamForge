# Phases — TeamForge

> Delivery order for a solo developer. Each phase is a deployable increment. Ship each phase before starting the next.

---

## Phase 0: Foundation (Week 1–2)
**Goal:** Repo scaffolding, dev environment, database schema, auth — zero features, 100% infrastructure.

- [x] Initialize project structure — standalone `frontend/` and `backend/` (separated from pre-M1 Turborepo `apps/web`, `apps/api`, `packages/shared`)
- [x] Set up pnpm package management (independent `frontend/` and `backend/`)
- [x] Configure TypeScript (strict) across all packages
- [x] Set up Vite + React + React Router in `frontend/`
- [x] Set up Express + TypeScript in `backend/`
- [x] Install and configure Tailwind CSS v4 + shadcn/ui
- [x] Set up Prisma + PostgreSQL (local via Docker Compose) — *container `teamforge-postgres` healthy; `20261126000000_init` applied via `prisma migrate dev` and seeded via `prisma/seed.ts`*
- [x] Set up Redis (local via Docker Compose) — *container `teamforge-redis` healthy; Socket.io Redis adapter and `GET /api/v1/health` verified `connected`*
- [x] Design and migrate core database schema:
  - Workspace, User, Member, Team, Role, Permission *(applied via `backend/prisma/migrations/20261126000000_init/migration.sql`)*
- [x] Integrate Clerk (sign-up, sign-in, JWT verification)
- [x] Build auth middleware (Clerk JWT → user resolution → tenant resolution)
- [x] Build tenant middleware (workspace_id injection for all queries)
- [x] Build RBAC middleware (permission checking)
- [x] Set up ESLint + Prettier across `frontend/` and `backend/`
- [x] Set up Vitest for both apps
- [x] Create `.env.example` and document setup in README
- [ ] Deploy skeleton: Vercel (web) + Railway (api) + Neon (db) + Upstash (redis) — *`frontend/vercel.json`, `backend/Dockerfile`, `backend/railway.toml`, and `.github/workflows/ci.yml` created; live cloud provisioning pending credentials*

**Deliverable:** User can sign up, create a workspace, and see an empty dashboard shell. API is live with health check.

---

## Phase 1: Team Hierarchy & Roles (Week 3–4)
**Goal:** Multi-hierarchical teams with role-based access.

- [x] API: CRUD endpoints for teams (with nesting / `parent_team_id`)
- [x] API: `GET /teams/tree` returns full hierarchy
- [x] API: CRUD for roles + permission matrix
- [x] API: Member management (invite via email, assign role, remove)
- [x] API: Default roles seeded on workspace creation (Admin, Manager, Member, Viewer)
- [x] UI: Sidebar with workspace navigation tree (teams as collapsible tree nodes)
- [x] UI: Team detail page (members list, sub-teams, settings)
- [x] UI: Role management page (create/edit roles, permission checkboxes)
- [x] UI: Invite members modal (email input, role selector)
- [x] UI: Member profile page (basic info, role, teams)
- [x] Shared: Zod schemas for team/role/member requests
- [x] Tests: Unit tests for team service, role permission checks

**Deliverable:** Admin can build a full org tree, create custom roles, and invite members who see the correct UI based on their permissions.

---

## Phase 2: Real-Time Chat (Week 5–7)
**Goal:** Slack-like messaging with channels, DMs, threads.

- [x] API: Channel CRUD (public, private, DM, group DM)
- [x] API: Auto-create channel for each team
- [x] API: Message CRUD with pagination (cursor-based)
- [x] API: Thread support (messages with `thread_parent_id`)
- [x] API: File upload endpoint (S3 pre-signed URL generation)
- [x] Socket.io: Server setup with Redis adapter
- [x] Socket.io: Auth (Clerk JWT on handshake)
- [x] Socket.io: Room management (join/leave channel rooms)
- [x] Socket.io: Events — message:new, message:update, message:delete
- [x] Socket.io: Typing indicators (debounced)
- [x] Socket.io: Online presence tracking
- [x] UI: Channel list sidebar (grouped by team, with unread badges)
- [x] UI: Message input with rich text toolbar + file attach
- [x] UI: Message list (virtualized for performance)
- [x] UI: Message bubble (avatar, timestamp, reactions, edit/delete, thread indicator)
- [x] UI: Thread panel (slide-out)
- [x] UI: DM list and DM conversation view
- [x] UI: Emoji picker + reaction display
- [x] UI: @mention autocomplete
- [x] UI: Pinned messages panel
- [x] UI: Search messages (full-text search via API)
- [x] UI: Unread tracking (last-read timestamp per channel per user)
- [x] Shared: Message types, channel types, socket event types
- [x] Tests: Socket event handling tests, message service tests

**Deliverable:** Team members can send real-time messages in channels and DMs, reply in threads, share files, react with emoji, and search message history.

---

## Phase 3: HR Portal — Leave & Attendance (Week 8–9)
**Goal:** Leave management and daily attendance tracking.

- [x] DB: LeaveType, LeaveBalance, LeaveRequest, Holiday, Attendance tables
- [x] API: CRUD for leave types (admin-configurable)
- [x] API: Leave balance endpoints (allocated, used, remaining per member)
- [x] API: Leave request workflow (submit → manager approve/reject → HR notify)
- [x] API: Holiday calendar CRUD (company-wide + regional)
- [x] API: Attendance clock-in/clock-out + daily summary
- [x] UI: Leave dashboard (personal balances, upcoming holidays, pending requests)
- [x] UI: Leave request form (type, dates, reason)
- [x] UI: Manager approval queue (approve/reject with comment)
- [x] UI: Holiday calendar view (month view with holidays highlighted)
- [x] UI: Attendance log (daily check-in/out, total hours, weekly summary)
- [x] Email: Notifications for leave request, approval, rejection
- [x] Shared: Leave/attendance Zod schemas
- [x] Tests: Leave approval workflow tests, balance calculation tests

**Deliverable:** Employees can request leave, managers approve/reject, everyone sees holiday calendar, and daily attendance is tracked.

---

## Phase 4: HR Portal — Payroll, Reviews, Onboarding (Week 10–11)
**Goal:** Complete the HR suite.

- [x] DB: Payroll, ReviewCycle, Review, OnboardingChecklist, ChecklistItem tables (`20261204140351_add_hr_suite_leads_kb`)
- [x] API: Payroll CRUD (admin enters salary info, employees view read-only)
- [x] API: Review cycles (create cycle, assign reviewers, submit reviews)
- [x] API: Onboarding checklists (templates, assign to new hires, track completion)
- [x] UI: Payroll view (salary breakdown, deductions, net pay — read-only for employees)
- [x] UI: Admin payroll management (enter/edit salary data per member)
- [x] UI: Review cycle creation + self-review form + manager review form
- [x] UI: 360 feedback view (aggregated anonymized feedback)
- [x] UI: Onboarding checklist (new hire sees their checklist, checks off items)
- [x] UI: Admin template builder for onboarding checklists
- [x] Email: Review cycle notifications, onboarding reminders
- [x] Tests: Payroll service tests, review cycle tests

**Deliverable:** Full HR portal — leaves, attendance, payroll display, performance reviews, and new hire onboarding.

---

## Phase 5: Leads Pipeline (Week 12–13)
**Goal:** CRM-lite with Kanban board.

- [x] DB: Lead, PipelineStage, LeadActivity, CustomField tables (`20261204140351_add_hr_suite_leads_kb` + seeded defaults)
- [x] API: Lead CRUD with custom fields
- [x] API: Pipeline stages CRUD (configurable per workspace)
- [x] API: Lead stage transitions (move between stages)
- [x] API: Lead activity log (auto-generated + manual notes)
- [x] API: Lead scoring (configurable rules)
- [x] API: CSV import/export
- [x] API: Pipeline analytics (conversion rates, avg time per stage, funnel)
- [x] UI: Kanban board with drag-and-drop (react-beautiful-dnd or dnd-kit)
- [x] UI: Lead card (name, company, score, assignee, stage)
- [x] UI: Lead detail panel (all fields, activity timeline, custom fields)
- [x] UI: Pipeline configuration (add/rename/reorder stages)
- [x] UI: CSV import wizard
- [x] UI: Lead list view (table with filters and sorting)
- [x] Shared: Lead/pipeline Zod schemas
- [x] Tests: Lead service tests, stage transition tests

**Deliverable:** Sales team can manage leads through a visual Kanban pipeline with full activity history and analytics.

---

## Phase 6: Knowledge Base (Week 14–15)
**Goal:** Internal wiki with publishing workflow.

- [x] DB: Page, PageVersion, Comment, Template tables (`20261204140351_add_hr_suite_leads_kb` + seeded defaults)
- [x] API: Page CRUD with version history
- [x] API: Publishing workflow (draft → in_review → published)
- [x] API: Comments on pages
- [x] API: Template CRUD
- [x] API: Full-text search across pages
- [x] UI: Rich text editor (Tiptap or Plate — supports bold, lists, headings, code, tables, images)
- [x] UI: Page tree sidebar (hierarchical pages, team-scoped + workspace-wide)
- [x] UI: Version history with diff view
- [x] UI: Comment thread on pages
- [x] UI: Template picker when creating new page
- [x] UI: Publishing status badges + review flow
- [x] UI: Announcement banner (pinned to workspace or team)
- [x] UI: Markdown toggle (rich ↔ raw markdown editing)
- [x] Tests: Page service tests, version diff tests

**Deliverable:** Teams can create, review, publish, and search internal documentation with full version history.

---

## Phase 7: Dashboard & Analytics (Week 16)
**Goal:** Role-based dashboards with live data.

- [x] API: Aggregation endpoints for dashboard stats (`GET /api/v1/dashboard/stats`, `GET/PUT /api/v1/dashboard/widgets`)
  - Team overview (member count, active/inactive)
  - Leave summary (pending, upcoming, balances)
  - Leads funnel (counts per stage, conversion rates)
  - Attendance stats (present today, late, absent)
  - Activity feed (recent messages, approvals, leads)
  - Revenue metrics (leads won, deal values)
  - Task completion rates
- [x] API: Redis caching for expensive aggregation queries (5 min TTL)
- [x] UI: Admin dashboard (all workspace metrics)
- [x] UI: Manager dashboard (team-scoped metrics)
- [x] UI: Member dashboard (personal metrics — my leaves, my leads, my attendance)
- [x] UI: Widget cards (stat cards with sparkline charts)
- [x] UI: Charts (bar, line, pie) via Recharts
- [x] UI: Activity feed component
- [x] UI: Date-range picker for filtering
- [x] UI: Custom widget configuration (admin picks which widgets appear)
- [x] Tests: Dashboard aggregation tests

**Deliverable:** Every user sees a dashboard tailored to their role, with real-time stats and configurable widgets.

---

## Phase 8: Notifications & Integrations (Week 17)
**Goal:** Complete notification system + Google Calendar sync.

- [x] DB: Notification, NotificationPreference tables (`Notification`, `NotificationPreference`, `PushSubscription`, `GoogleCalendarConnection` via `20261204185326_add_notifications_and_google_calendar`)
- [x] API: Notification CRUD (create, list, mark read, mark all read)
- [x] API: Notification preferences per user (which events trigger which channels)
- [x] API: Browser push notification endpoint (Web Push API)
- [x] API: Google Calendar OAuth2 integration
- [x] API: Sync approved leaves + holidays to Google Calendar
- [x] Service: Background job for async email notifications (BullMQ + Redis)
- [x] UI: Notification center (bell icon, dropdown, unread count, mark as read)
- [x] UI: Notification settings page (toggle per event type × channel)
- [x] UI: Google Calendar connect button + sync status
- [x] Email: React Email templates for all notification types
- [x] Tests: Notification service tests, calendar sync tests

**Deliverable:** Users receive in-app, email, and push notifications. Leaves and holidays sync to Google Calendar.

---

## Phase 9: Billing & Polish (Week 18–19)
**Goal:** Stripe billing, free/paid plan gating, final polish.

- [x] DB: Subscription, Plan tables
- [x] API: Stripe checkout session creation
- [x] API: Stripe webhook handler (subscription.created, .updated, .deleted, invoice.paid)
- [x] API: Plan/feature gating middleware (check workspace plan before allowing premium features)
- [x] API: Stripe customer portal redirect
- [x] UI: Pricing page (Free vs Pro vs Enterprise)
- [x] UI: Billing settings (current plan, usage, upgrade/downgrade, invoices)
- [x] UI: Upgrade prompts when hitting free-tier limits
- [x] Polish: Loading states, error boundaries, empty states for all pages
- [x] Polish: Responsive design pass (mobile-friendly via Tailwind breakpoints)
- [x] Polish: Dark/light theme toggle + system preference detection
- [x] Polish: Keyboard shortcuts for power users (chat, navigation)
- [x] Polish: Onboarding tour for new workspace admins
- [x] Performance: Bundle analysis + code splitting optimization
- [x] Security: Penetration testing checklist (OWASP top 10)
- [x] Docs: API documentation (auto-generated from Zod schemas or Swagger)
- [x] Tests: E2E tests for critical flows (Playwright)

**Deliverable:** Production-ready app with billing, polished UI, and comprehensive test coverage.

---

## Phase 10: Launch Prep (Week 20)
**Goal:** Go live.

- [ ] Production environment setup (all services, DNS, SSL) *(Dockerfile non-root `USER node`, `railway.toml` `preDeployCommand`, `env.ts` production assertions & `docs/PRODUCTION_RUNBOOK.md` ready; live provisioning awaits cloud accounts/domain)*
- [x] Monitoring & alerting (Sentry for errors, Uptime Robot for availability)
- [ ] Database backups (automated daily via hosting provider) *(supplemental `scripts/backup-db.sh` & `scripts/backup-db.ps1` added; managed Neon PITR toggle pending cloud provisioning)*
- [x] Rate limiting tuning for production traffic
- [x] Load testing (simulate 100 concurrent users per workspace)
- [x] Landing page with product screenshots + feature list
- [x] Legal: Privacy policy, Terms of Service
- [ ] Launch on Product Hunt / Hacker News / Twitter
- [x] Collect initial user feedback → plan v2 roadmap *(in-app `FeedbackModal`, `POST/GET /api/v1/feedback`, PostgreSQL `Feedback` table)*

**Deliverable:** TeamForge is live, monitored, and accepting real users.

---

## Timeline Summary

| Phase | Duration | Focus |
|---|---|---|
| 0 — Foundation | Week 1–2 | Infra, auth, schema, deploy |
| 1 — Teams & Roles | Week 3–4 | Hierarchy, RBAC, invites |
| 2 — Chat | Week 5–7 | Real-time messaging |
| 3 — HR: Leave & Attendance | Week 8–9 | Core HR features |
| 4 — HR: Payroll, Reviews, Onboarding | Week 10–11 | Full HR suite |
| 5 — Leads Pipeline | Week 12–13 | CRM-lite Kanban |
| 6 — Knowledge Base | Week 14–15 | Internal wiki |
| 7 — Dashboard | Week 16 | Analytics & reporting |
| 8 — Notifications & Calendar | Week 17 | Notifications, Google Calendar |
| 9 — Billing & Polish | Week 18–19 | Stripe, UX polish, testing |
| 10 — Launch | Week 20 | Go live |

> **v1 Core Platform & UI Polish Complete** (`Acme Cloud HQ` demo seed, `Design.md` dashboard upgrade, `Archify` `#x-factors` diagram, custom `Forged TF Keystone` brand logo suite, and v1 checks all passing).

---

# Part II — v2: AI Connector + Self-Hosted Workspace Phases

> Execution is strictly sequential and gated: every phase completes implementation, automated real-dependency tests, and Astra acceptance evidence before dependent phases start.

---

## v2 Phase 0: Architecture & Execution Baseline
**Goal:** Establish Git history cleanly, approve dependencies (`Rules.md`), lock the supported MCP client & config contract, and de-risk Keycloak RFC 8707 MCP OAuth + Garage S3 via working prototypes.

- [ ] Fix local Git repository ownership, commit initial clean baseline on `main`, and verify existing backend/frontend tests
- [ ] Add automated shared-contract parity check script between `backend/src/shared/` and `frontend/src/shared/`
- [ ] Approve new v2 packages (`@modelcontextprotocol/sdk`, `oidc-client-ts`, `jose`, `nodemailer`, `adm-zip`/`yauzl`, `keytar` / OS credential helper)
- [ ] Prototype **Early Technical Gate**: pin Keycloak version, test PKCE login, experimental Resource Indicator (`aud = https://<host>/mcp`) enforcement, wrong-audience rejection, and Garage S3 presigned upload/download

**Gate Evidence:** Clean committed repo, green baseline suites, live prototype trace showing OAuth login, audience-bound MCP token validation, and signed Garage upload/read.

---

## v2 Phase 1: Shared Authorization Foundation & Audit Trail
**Goal:** Move permission & relationship checks into transactional business services driven by one explicit `ActorContext` across HTTP, MCP, and background jobs.

- [ ] Introduce `ActorContext` (`source: 'http' | 'mcp' | 'worker' | 'system'`, `userId`, `workspaceId`, `memberId`, `roleId`, `permissions`, optional `mcp`)
- [ ] Harden `createTenantPrisma` transaction propagation and add same-workspace nested foreign-key checks (`assertSameWorkspaceRecords`)
- [ ] Enforce RBAC, HR self/team/all visibility, and private-channel membership inside services (so MCP/workers cannot bypass Express middleware)
- [ ] Add `AuditEvent` schema model and transactional audit writer across mutations

**Gate Evidence:** Real PostgreSQL integration tests rejecting cross-workspace reads/writes/nested connects (`403`), private channel leaks, and unauthorized payroll/review reads.

---

## v2 Phase 2: Independent Login (Keycloak) & Safe User Migration
**Goal:** Bundle Keycloak, remove runtime dependency on Clerk & `svix` webhooks cleanly, preserve all existing IDs, and support self-hosted onboarding/MFA.

- [ ] Add `AuthIdentity (issuer, subject -> userId)` and `ActivationToken`, make `User.clerkId` nullable during migration
- [ ] Implement OIDC JWT JWKS verifier (`jose`) + Keycloak Admin client replacing `lib/clerk.ts` and `/api/v1/auth/webhook`
- [ ] Add First-Admin setup flow, admin-issued single-use activation links, password setup/reset, WebAuthn/TOTP MFA config, and session revocation on logout/removal
- [ ] Switch frontend SPA (`oidc-client-ts` PKCE) and Socket.io handshakes to OIDC tokens; remove `@clerk/react` & `@clerk/backend` after migration tests pass

**Gate Evidence:** Fresh install runs without Clerk keys; migrated `User.id`/`Member.id`/`Workspace.id` intact; duplicate-email takeover blocked; logout & disabled memberships revoke access immediately.

---

## v2 Phase 3: Standalone Runtime, Garage S3, Caddy & Docker Compose
**Goal:** Package complete zero-SaaS VPC installation using Compose + Caddy + Garage S3 + separate worker runtime.

- [ ] Extract BullMQ queues into standalone `backend/src/worker.ts` separate from stateless API process
- [ ] Add `GET /api/v1/config` public runtime endpoint, optional `nodemailer` SMTP transport, and admin-copyable invite/activation links
- [ ] Configure Garage S3 (with custom endpoint & path-style support) + `StoredFile` download authorization
- [ ] Add `DEPLOYMENT_MODE=self_hosted` disabling Stripe/402 quotas and displaying *"Self-Hosted Enterprise (No Quotas)"* in Billing Settings
- [ ] Deliver `docker-compose.self-hosted.yml` (Caddy TLS proxy, Frontend, API, Worker, Keycloak, PostgreSQL 16, Redis 7, Garage, migration job, secret generator)

**Gate Evidence:** Clean Compose install, restart, and upgrade preserve all data; core login, chat, HR, CRM, and KB work with outbound internet blocked.

---

## v2 Phase 4: Daily-Use Chat Reliability & Search
**Goal:** Harden messaging for multi-replica HA and daily workspace adoption.

- [ ] Add `clientMessageId` idempotency constraint on `Message` and Socket reconnect delta sync + unread synchronization
- [ ] Move Socket.io presence tracking from in-memory `Map` to Redis shared state across API replicas
- [ ] Enforce instant channel room eviction & file download denial when membership/channel access is revoked
- [ ] Add PostgreSQL GIN `tsvector` full-text search indexes across chat messages and KB pages

**Gate Evidence:** Two-browser Playwright tests verify channels, DMs, threads, `@mentions`, attachments, search, zero duplicate sends on retry, and instant revocation.

---

## v2 Phase 5: Slack Migration Wizard & Resumable Worker
**Goal:** Let admins safely import Slack workspace exports into TeamForge with full progress tracking and audit reports.

- [ ] Add `ImportJob` and `ImportMapping (workspaceId, entityType, externalId -> targetId)` models
- [ ] Build safe Slack ZIP inspector (zip-bomb/path-traversal protection, constrained Slack file fetches, missing-asset transparency)
- [ ] Execute idempotent resumable imports inside `worker.ts` suppressing historical notifications and preserving timestamps, threads, reactions, and private channels
- [ ] Create unmapped Slack authors as inactive `pending_activation` users/members until explicitly mapped or activated
- [ ] Build frontend Slack Import Wizard (upload → inspect → map users/channels → dry-run preview → live worker progress → final report)

**Gate Evidence:** Repeat import creates `0` duplicates; private channels keep access isolation; unactivated imports cannot sign in; worker resume skips resent historical notifications.

---

## v2 Phase 6: OAuth-Protected `/mcp`, Local Bridge & Bounded Reads
**Goal:** Connect Claude, ChatGPT, Cursor, and VS Code safely to TeamForge data under user+client+workspace grants and strict HR consent.

- [ ] Implement Streamable HTTP `/mcp` via `@modelcontextprotocol/sdk` + `.well-known/oauth-protected-resource` discovery + per-call permission ∩ grant ∩ policy enforcement
- [ ] Add `AiGrant`, `WorkspaceAiPolicy`, and per-member `HrAiConsent` models + bounded read tools across directory, teams, chat, HR, leads, KB, and dashboard
- [ ] Enforce dual opt-in (Admin + Member) on `hr_payroll_read` / `hr_reviews_read` and mask anonymous reviewer identities permanently
- [ ] Build `@teamforge/mcp-bridge` stdio-to-HTTP CLI with OAuth PKCE & OS keychain storage
- [ ] Build `AI Connections` Settings page (client setup snippets, grant/revoke UI, consent toggles, MCP activity feed)

**Gate Evidence:** Claude, ChatGPT, and local bridge IDE clients connect & read allowed scopes; expired/revoked/wrong-audience/wrong-workspace tokens fail; unauthorized payroll/reviews & anonymous identities remain hidden.

---

## v2 Phase 7: Human-Approved AI Actions & Outbox
**Goal:** Enable AI proposals across Chat, HR Leave/Onboarding, Leads, and KB drafts requiring explicit interactive user approval in TeamForge before execution.

- [ ] Add `ActionProposal` (`15m` expiry, optimistic target `version`, `idempotencyKey`), `OutboxEvent` transactional worker dispatch, and target `version` columns
- [ ] Expose proposal creation/status MCP tools (leave approve/reject, onboarding assign/complete, chat post/reply, lead create/update/stage, KB create/update draft) — excluding destructive admin actions
- [ ] Restrict `/api/v1/proposals/:id/approve|reject` to interactive user sessions (explicitly rejecting MCP tokens) with atomic version check + `AuditEvent` logging
- [ ] Build TeamForge Action Confirmation preview screen & AI Audit History log

**Gate Evidence:** MCP credentials rejected on approval endpoint (`403`); replay confirmation executes once; modified records trigger stale-version rejection; revoked permissions block execution.

---

## v2 Phase 8: Kubernetes Helm Chart & Backup/Restore Operations
**Goal:** Deliver multi-replica Kubernetes packaging with security isolation and verified disaster recovery.

- [ ] Build `deploy/helm/teamforge/` (`Chart.yaml`, `values.yaml`, API >= 2 replicas, Worker, Frontend, Keycloak, Garage, Postgres/Redis StatefulSets or external DB, pre-upgrade migration `Job`, probes, `NetworkPolicy`, TLS `Ingress`)
- [ ] Verify 2+ API pods sharing Redis presence & cross-pod Socket.io/MCP delivery + add Prometheus `/metrics`
- [ ] Deliver full backup & restore scripts (`PostgreSQL` + `Keycloak` + `Garage S3`) and complete operational runbooks (`docs/`)

**Gate Evidence:** Clean Kubernetes cluster install, pod kill/upgrade preserving data, cross-pod Socket/MCP verification, and full restore drill recovery.

---

## v2 Phase 9: Combined Beta Qualification & Load Sign-Off
**Goal:** Certify complete v2 product readiness on both Docker Compose and Kubernetes.

- [ ] Run end-to-end product journey on both Compose & Kubernetes (setup → Slack import → chat → MCP connect → read + consent → confirm proposal → revoke → restore)
- [ ] Execute authenticated multi-flow load tests (`100` concurrent users Compose host / `500` concurrent Kubernetes pods) verifying chat p95 `< 200ms` and API read p95 `< 500ms`
- [ ] Complete Astra final release evidence & defect sign-off with zero critical/high unresolved issues
