# Memory — TeamForge

> This file is a living log. Start updating it when the first line of code is written. Record decisions, blockers, lessons learned, and progress.

---

## Status

**Current Phase:** v1 Shipped & Verified (Landing/Dashboard/`Acme Cloud HQ` Seed/Custom Brand Logo Complete); **v2 Phase 0–9 Plan Approved & Ready to Execute (`AI Connector + Self-Hosted Workspace`)**
**Last Updated:** 2026-12-06
**Next Action:** Commit baseline Git history (`main`), run v2 Phase 0 prototypes (Keycloak RFC 8707 MCP OAuth + Garage S3), and advance strictly through Phases 0–9 acceptance gates.

---

## Decision Log

| # | Date | Decision | Context | Alternatives Considered |
|---|---|---|---|---|
| 1 | 2026-11-26 | Monorepo with Turborepo | Need shared types between FE/BE | Separate repos, Nx |
| 2 | 2026-11-26 | Shared DB multi-tenancy (tenant_id) | Simpler for v1, can migrate later | Schema-per-tenant, DB-per-tenant |
| 3 | 2026-11-26 | Clerk for auth | Faster than rolling own, good DX | NextAuth, Lucia, custom JWT |
| 4 | 2026-11-26 | Socket.io over native WS | Easier reconnection, Redis adapter | ws library, Ably, Pusher |
| 5 | 2026-11-26 | REST over GraphQL/tRPC | Team familiarity, simpler debugging | tRPC (considered for monorepo), GraphQL |
| 6 | 2026-11-26 | `@clerk/backend` + Svix + `WeakMap` request context in `apps/api` | Avoids Express namespace augmentation / pnpm transitive `@types/express-serve-static-core` coupling and shares token verifier cleanly with Socket.io | `@clerk/express`, `declare global namespace Express` |
| 7 | 2026-11-26 | Store `plan` as `VarChar(24)` + `as const` TS validation instead of Prisma enum | Matches `Rules.md` ("No enums") cleanly across shared + DB | Prisma `enum` |
| 8 | 2026-11-26 | Separate codebase into standalone `frontend/` and `backend/` folders (M1) | Remove Turborepo monorepo wrapper and inline `packages/shared` + `packages/config` into `frontend/` and `backend/` for independent production maintenance and builds | Turborepo monorepo (`apps/*`, `packages/*`) |
| 9 | 2026-11-27 | Confirmed Railway (API) and Neon PostgreSQL (DB) for Step 5 deployment | User selection during Phase 0 wrap-up alongside existing Vercel (FE) + Upstash (Redis) defaults | Render, Fly.io, Supabase DB, Railway Postgres |
| 10 | 2026-11-28 | Upgraded `@clerk/clerk-react` v5 → `@clerk/react` v6.19.7 & `@clerk/backend` v1 → v3.33.1; isolated `.env` in Vitest | Clerk `2026-08-20` API rejected `@clerk/clerk-react` v5 as outdated (`KNKq7L3W`); test env isolation stops local `.env` from leaking into unit tests | Pinning older Clerk API version |
| 11 | 2026-11-28 | Adopted `@tanstack/react-virtual` (FE) and `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` (BE) for Phase 2 | Virtualized message lists & pre-signed S3 attachment uploads requested in `Architecture.md` / `Phases.md` | Non-virtualized lists, direct multipart API proxy |
| 12 | 2026-11-28 | Dual S3 pre-signed URLs + HMAC-signed local dev upload fallback (`backend/uploads/`) | Allows full file attach & image preview workflow locally without S3 credentials while using real S3 pre-signed URLs when `AWS_*` & `S3_BUCKET_NAME` are set | Blocking attachments until S3 provisioning |
| 13 | 2026-11-28 | Native `fetch` Resend email integration + Pino structured log fallback + `YYYY-MM-DD` date strings in HR schemas | Delivers leave request/review emails via Resend REST API without adding dependencies, logs cleanly when `RESEND_API_KEY` is unset, and prevents UTC timezone off-by-one shifts on leave/holiday/attendance dates | Adding `resend` SDK, storing JS `DateTime` without date-only normalization |
| 14 | 2026-12-01 | Server-computed payroll netPay with JSONB line items, masked peer 360° identity, and cloned onboarding templates | Computes `netPay` server-side from itemized allowances/deductions, hides `reviewerId`/`reviewer` for `isAnonymous: true` peer reviews outside raw HR admin lists, and clones template `ChecklistItem` rows cleanly onto each new hire checklist | Separate payroll line-item SQL tables, mutable shared checklist references |
| 15 | 2026-12-02 | Native HTML5 Kanban drag-and-drop + accessible stage switcher (`0` new deps), normalized `LeadScoringRule`, and RFC-4180 CSV helper | Avoids React 19 peer conflicts (`react-beautiful-dnd`) and extra bundle weight per `Rules.md`, tracks historical stage dwell (`durationMs`) on `LeadActivity`, and sanitizes formula-prefixed CSV exports | `@dnd-kit/core`, storing scoring rules as raw JSON on `Workspace` |
| 16 | 2026-12-02 | Tiptap v3 (`@tiptap/react` + `StarterKit` + `TableKit` + `Image` + `Placeholder`), `isomorphic-dompurify` (BE) / `dompurify` (FE), and scoped KB image uploads | User approved rich-text packages and dual upload + URL image embedding; enforces server-side HTML sanitization on KB pages/versions and supports bidirectional Rich Text ↔ Markdown editing | Plate editor, external URL-only images |
| 17 | 2026-12-04 | Recharts v3 (`vendor-charts` + `vendor-d3` chunks), `Workspace.dashboardConfig` JSON (`20261204143910_add_workspace_dashboard_config`), Onboarding + Review task aggregation, and 5-minute Redis caching | User approved Recharts, PostgreSQL persistence for admin widget customization (`GET/PUT /api/v1/dashboard/widgets`), and aggregating existing `ChecklistItem` + `Review` rows for task completion rates | Zero-dep SVG charts, client-only localStorage widget config, standalone Task table |
| 18 | 2026-12-05 | `bullmq` + `web-push`, `@react-email/components` + `@react-email/render` + `react` in `backend/`, and native Google OAuth2 / Calendar REST v3 `fetch` (+ ICS preview fallback) | User approved BullMQ + Web Push + React Email packages and zero-dep Google Calendar REST v3 + HMAC state tokens (`20261204185326_add_notifications_and_google_calendar`) | Full `googleapis` SDK, HTML-string-only emails |
| 19 | 2026-12-05 | Official `stripe` SDK + zero-dep Zod-driven OpenAPI 3.1 docs (`GET /api/v1/docs`) + `@playwright/test` Chromium E2E (`20261205051651_add_billing_plans_and_subscriptions`) | User approved Stripe SDK, zero-dep OpenAPI from Zod schemas, and Playwright E2E; supports local demo tier upgrades when Stripe keys are unset, enforces `402 PLAN_LIMIT_REACHED` quota middleware (`requirePlanQuota`) + global `<UpgradePromptModal />`, splits `@tiptap`/`prosemirror` into `vendor-editor` | Stripe-only hard fail locally, external Swagger/Redoc bundle dependencies |
| 20 | 2026-12-05 | Zero-dep Sentry Envelope HTTP telemetry + Redis-backed `RedisRateLimitStore` + public `/`, `/privacy`, `/terms` marketing/legal routes + `Feedback` backlog API (`20261205064958_add_feedback`) + zero-dep Node `100`-user load test | Avoids unapproved package installs (`@sentry/*`, `autocannon`) while delivering real Sentry ingestion, horizontal rate limits with `trust proxy`, fixed Node 22 ESM `web-push` named import crash discovered during load benchmark, and built self-contained `tsx scripts/load-test.ts` | Installing `@sentry/node`, `@sentry/react`, `autocannon`, `rate-limit-redis` |
| 21 | 2026-12-06 | `Design.md` ("Chatwoot Modern Support") UI upgrade, Bklit/BoardUI charts & tables, Chatwoot-style marketing rails, Archify `#x-factors` interactive architecture flowchart, & light editorial footer | Aligned authenticated dashboard (`Card`, `Badge`, sidebar icons, charts) & marketing routes cleanly around high-contrast light Swiss grid typography (`Haskoy`), interactive `Archify` diagram (`frontend/public/diagrams/teamforge-architecture.html`), and clean Baseten-inspired 4-column light footer (`site-footer.tsx`) | Dark landing canvas (`Gradient ASCII`), static text-only footer |
| 22 | 2026-12-06 | Rich multi-department demo company seed (`seed-company.ts` — `Acme Cloud HQ`) + dev-only onboarding helper (`AUTO_JOIN_DEMO_COMPANY`) | Populates realistic Chat, HR leaves/attendance/payroll/reviews/onboarding, CRM Kanban leads, and KB pages; `NODE_ENV === 'development'` opt-in lets authenticated dev sessions test immediately | Empty manual onboarding setup |
| 23 | 2026-12-06 | Custom geometric brand identity (`brand-logos.tsx` — Forged `TF` Keystone + Diamond Spark & `public/favicon.svg`) | Replaced placeholder `<Building2 />` marks across navbar, auth pages, workspace bar, footer lockup, and HTML favicon using crisp `#1875EE`/`#1C2024`/`#7E5BDC` SVG vectors | Stock Lucide building icons |
| 24 | 2026-12-06 | v2 Auth Direction (Astra Spec + `/grill-me`): Full migration from Clerk to bundled Keycloak once Phase 2 verifies | Eliminates third-party SaaS auth dependency for self-hosted VPC customers while keeping single clean identity stack (`AuthProvider` + `AuthIdentity`, `no silent email auto-link`) | Dual permanent Clerk + Keycloak runtime maintenance |
| 25 | 2026-12-06 | v2 Storage, Gateway & Billing UX: Caddy auto-TLS + Garage S3 + Quota-free Self-Hosted mode | Removes AWS/Stripe hard dependencies via bundled Caddy & Garage (custom S3 endpoint configurable) and surfaces "Self-Hosted Enterprise (No Quotas)" status in Billing Settings | Nginx/Traefik manual certs, blocking quotas without Stripe |
| 26 | 2026-12-06 | v2 MCP Connector Matrix & HR Action Boundaries: Claude, ChatGPT, Cursor/VS Code (`@teamforge/mcp-bridge`) + `ActionProposal` + double opt-in HR consent | Supports both Streamable HTTP `/mcp` and OS-keychain local stdio bridge; payroll/reviews require admin enablement + user opt-in; AI writes limited strictly to confirmed proposals (`15m` expiry, optimistic version check) | Unconditional HR reads, browser-less MCP write execution |
| 27 | 2026-12-06 | v2 Slack Migration Identity Policy & Gated Execution Order (Phases 0–9) | Unmapped Slack users persist as inactive `pending_activation` `User`/`Member` records preserving FK ownership cleanly until admin activation; execute Phases 0–9 sequentially behind verification gates | Placeholder author table, un-gated parallel rollouts |

---

## Blockers

| # | Date | Blocker | Impact | Resolution | Resolved |
|---|---|---|---|---|---|
| 1 | 2026-11-26 | Docker Desktop daemon not running locally | Cannot apply `prisma migrate dev` or test live PostgreSQL/Redis connections locally | Started `docker compose up -d`, applied `20261126000000_init`, seeded demo workspace/roles, verified DB & Redis connected | Resolved (2026-11-28) |
| 2 | 2026-11-26 | External cloud accounts & Open Questions 1–5 not supplied (Clerk, Neon, Upstash, Railway/Render, Vercel, domain) | Cannot provision or verify live Step 5 cloud deployments unattended | Created `frontend/vercel.json`, `backend/Dockerfile`, `backend/railway.toml`, and `.github/workflows/ci.yml` ready for deployment | Open |
| 3 | 2026-12-01 | Docker Desktop daemon stopped (`npipe:////./pipe/dockerDesktopLinuxEngine` unreachable) | Blocked executing `prisma migrate dev` for Phase 4, Phase 5, and Phase 6 (`Template`, `Page`, `PageVersion`, `Comment`) models and live PostgreSQL API smoke tests | Started Docker Desktop, ran `docker compose up -d`, applied migration `20261204140351_add_hr_suite_leads_kb`, verified `prisma migrate status` up to date, and ran `pnpm --dir backend run db:seed` | Resolved (2026-12-04) |

---

## Lessons Learned

| # | Date | Lesson | Context |
|---|---|---|---|
| 1 | 2026-11-26 | pnpm v12 requires explicit `allowBuilds` / `pnpm approve-builds` for `@clerk/shared`, `prisma`, `@prisma/engines`, `@prisma/client`, and `esbuild` | Initial `pnpm install` failed with `ERR_PNPM_IGNORED_BUILDS` until build scripts were approved |
| 2 | 2026-11-26 | Separate `tsconfig.build.json` (excluding `src/**/*.test.ts`) keeps `tsc --noEmit` checking tests while preventing test JS emission into `dist/` | `packages/shared` & `apps/api` |
| 3 | 2026-11-26 | `WeakMap<IncomingMessage, RequestContextStore>` avoids `@typescript-eslint/no-namespace` and pnpm `@types/express-serve-static-core` declaration leakage | `apps/api/src/lib/request-context.ts` |

---

## Progress Tracker

### Phase 0: Foundation
- [x] Project scaffolding (pre-M1 monorepo `packages/config`, `packages/shared`, `apps/api`, `apps/web`; separated into standalone `frontend/` and `backend/` in M1)
- [x] Dev environment (`docker-compose.yml`, `.env.example`, ESLint, Prettier, CI workflow, `README.md`)
- [x] Frontend foundation (Vite + React 19 + Tailwind v4 + shadcn/ui primitives + Router v7 + Zustand + TanStack Query + Clerk guard + 3-pane layout)
- [x] Backend foundation (Express + helmet/cors/rate-limit/pino + Prisma core schema + initial migration + seed + Clerk JWT/tenant/RBAC middleware + Socket.io)
- [x] Local DB & Redis runtime (`docker compose up -d`, `prisma migrate dev`, `prisma seed`, live `/api/v1/health` DB + Redis `connected`)
- [ ] Cloud skeleton deploy (Vercel, Railway, Neon, Upstash — pending cloud credentials & production Clerk webhook)

### Phase 1: Teams & Roles
- [x] `WorkspaceInvite` model + Prisma migration `20261128074712_add_workspace_invites`
- [x] Teams hierarchy CRUD + `/api/v1/teams/tree` + cycle detection + team membership endpoints
- [x] Roles CRUD + grouped permission matrix + member invite/role/removal endpoints
- [x] Collapsible sidebar team tree + Teams, Team Detail, Members, Member Profile, and Role Settings pages
- [x] Unit & integration tests passing (38 backend tests, 15 frontend tests)

### Phase 2: Chat
- [x] `Channel`, `ChannelMember`, `Message`, and `MessageReaction` models + Prisma migration `20261128080955_add_chat_models`
- [x] Auto-created `#general` workspace channel & per-team public channels, DM/group-DM deduplication (`dmKey`), and cursor-paginated timeline & 1-level thread replies
- [x] S3 pre-signed PUT upload URL generation + signed local dev upload/serve endpoints (`/api/v1/uploads/*`), reaction toggling, moderator message pinning, and scoped full-text search
- [x] Socket.io channel room authorization (`channel:join`/`channel:leave`), `message:new`/`update`/`delete`, `reaction:update`, debounced typing indicators, and online member presence (`presence:update`)
- [x] Virtualized `ChatPage`, team-grouped channel/DM sidebar with unread badges & online dots, rich markdown composer (`@mention` autocomplete, emoji picker, file attach), slide-out thread/pinned drawers, and `Cmd+K` search modal
- [x] Shared chat contracts (`19` synced files, `0` diffs), backend (`12` files / `65` tests) & frontend (`11` files / `20` tests) Vitest suites + lint/typecheck/build passing

### Phase 3: HR — Leave & Attendance
- [x] `LeaveType`, `LeaveBalance`, `LeaveRequest`, `Holiday`, and `Attendance` models + Prisma migration `20261128084842_add_hr_leave_attendance`
- [x] Leave policies CRUD + default policy auto-seeding, yearly leave balance auto-initialization & adjustments, and working business-day calculation excluding weekends & company-wide holidays
- [x] Leave request submission, overlap detection, manager/HR team-scoped approval & rejection workflow, employee cancellation, and Resend/Pino email notifications
- [x] Company-wide & regional holiday calendar CRUD + attendance daily clock-in/clock-out (`half_day` threshold < 240 min) and weekly/monthly hours summary
- [x] Frontend `HrPage` tabbed portal (`/hr`, `/hr/approvals`, `/hr/holidays`, `/hr/attendance`, `/hr/policies`), interactive month holiday calendar, and sidebar navigation
- [x] Shared HR contracts (`22` synced files, `0` diffs), backend (`14` files / `80` tests) & frontend (`14` files / `24` tests) Vitest suites + lint/typecheck/build passing

### Phase 4: HR — Payroll, Reviews, Onboarding
- [x] `Payroll`, `ReviewCycle`, `Review`, `OnboardingChecklist`, `ChecklistItem` models + Prisma migration `20261204140351_add_hr_suite_leads_kb` (`schema.prisma`, `lib/prisma.ts`, Prisma Client `v6.19.3`)
- [x] Payroll REST API (`/api/v1/payroll/me`, `/api/v1/payroll`, `/api/v1/payroll/:memberId`) with server-computed `netPay` and strict self vs `HR_MANAGE` isolation
- [x] Review Cycles & 360° Feedback API (`/api/v1/reviews/*`) with self/manager/peer slot assignment, anonymized peer reviewer masking, and Resend/Pino assignment notifications
- [x] Onboarding Checklists & Template Builder API (`/api/v1/onboarding/*`) with template cloning, transactional completion progress tracking, and assignment notifications
- [x] Frontend HR Suite UI (`/hr/payroll`, `/hr/reviews`, `/hr/onboarding` tabs in `HrPage`, `PayrollPanel`, `ReviewsPanel`, `ReviewModals`, `OnboardingPanel`, `OnboardingModals`, `Sidebar`, `HeaderBar`)
- [x] Shared Phase 4 contracts (`23` synced files, `0` diffs), backend (`17` files / `95` tests) & frontend (`17` files / `28` tests) Vitest suites + Prettier/ESLint/tsc/build passing

### Phase 5: Leads Pipeline
- [x] `PipelineStage`, `CustomField`, `LeadScoringRule`, `Lead`, `LeadActivity` models + Prisma migration `20261204140351_add_hr_suite_leads_kb` + `prisma/seed.ts`
- [x] Pipeline configuration & scoring engine (`pipeline-config.service.ts`, `lead-scoring.service.ts`) with lazy default stages/rules, custom fields, stage reordering, and rule-based + manual override scoring
- [x] Leads CRUD, stage transitions with dwell tracking, activity log, CSV import/export, funnel analytics, and Resend/Pino assignment emails (`/api/v1/leads/*`)
- [x] Frontend `LeadsPage` (`/leads`, `/leads/list`, `/leads/analytics`, `/leads/settings`), `useLeadsStore`, `use-leads.ts` hooks with optimistic Kanban moves, Kanban board, list view, analytics, pipeline config, detail drawer, and CSV import wizard
- [x] Shared Leads contracts (`26` synced files, `0` diffs), backend (`20` files / `107` tests) & frontend (`21` files / `33` tests) Vitest suites + Prettier/ESLint/tsc/build passing

### Phase 6: Knowledge Base
- [x] `Template`, `Page`, `PageVersion`, `Comment` models + Prisma migration `20261204140351_add_hr_suite_leads_kb` + `prisma/seed.ts`
- [x] Backend KB services (`kb-sanitizer.service.ts`, `kb-templates.service.ts`, `pages.service.ts`, scoped KB image presign upload in `upload.service.ts`) with `isomorphic-dompurify` HTML sanitization, version line diffs & restore, parent cycle checks, publishing workflow, threaded comments, search, and pinned announcements (`/api/v1/pages/*`)
- [x] Frontend `KbPage` (`/kb`, `/kb/:pageId`), `useKbStore`, `use-kb.ts` hooks, Tiptap v3 rich/Markdown editor (`KbEditor`), page tree sidebar (`KbPageTree`), template picker (`KbCreatePageModal`), version history & diff drawer (`KbVersionHistoryPanel`), threaded comments (`KbCommentsSection`), and announcement banners (`KbAnnouncementsBanner`)
- [x] Shared KB contracts (`31` synced files, `0` semantic diffs), backend (`22` files / `117` tests) & frontend (`25` files / `40` tests) Vitest suites + Prettier/ESLint/tsc/build passing

### Phase 7: Dashboard
- [x] `Workspace.dashboardConfig` JSON column + Prisma migration `20261204143910_add_workspace_dashboard_config` applied to live PostgreSQL (`6` total migrations up to date)
- [x] Backend dashboard services (`dashboard-cache.service.ts`, `dashboard-widgets.service.ts`, `dashboard-aggregators.service.ts`, `dashboard.service.ts`) with role scope resolution (`DASHBOARD_ALL` / `DASHBOARD_TEAM` / `DASHBOARD_SELF`), team/leave/attendance/leads/revenue/task/activity aggregations, and 5-minute Redis caching (`tf:{workspaceId}:dashboard:stats:...`)
- [x] REST endpoints `GET /api/v1/dashboard/stats`, `GET /api/v1/dashboard/widgets`, `PUT /api/v1/dashboard/widgets` + `requireAnyPermission` middleware
- [x] Frontend `DashboardPage` (`/dashboard`), `useDashboardStore`, `use-dashboard.ts` hooks, Recharts `StatCard` sparklines, Bar/Line/Pie charts (`LeadsFunnelChartCard`, `RevenueMetricsCard`, `AttendanceTrendCard`, `LeaveSummaryPieCard`, `TaskCompletionCard`), `DateRangePicker`, `ActivityFeed`, `WidgetConfigModal`, and `HeaderBar` (`Phase 7`)
- [x] Shared Dashboard contracts (`34` synced files, `0` semantic diffs), backend (`23` files / `123` tests) & frontend (`30` files / `46` tests) Vitest suites + Prettier/ESLint/tsc/build passing

### Phase 8: Notifications & Calendar
- [x] `Notification`, `NotificationPreference`, `PushSubscription`, and `GoogleCalendarConnection` models + Prisma migration `20261204185326_add_notifications_and_google_calendar` applied to live PostgreSQL (`7` total migrations up to date)
- [x] React Email templates (`backend/src/emails/`) + BullMQ async email queue (`backend/src/jobs/email-queue.ts` wired into `server.ts` + Resend transport) + Web Push VAPID delivery (`web-push.service.ts`)
- [x] Notification CRUD, per-event × channel preferences, real-time Socket.io delivery (`SOCKET_EVENTS.NOTIFICATION_NEW`), dispatch hooks across Chat/HR/Leads/KB, and Google Calendar OAuth2 + approved leave/holiday sync (`/api/v1/notifications/*`, `/api/v1/integrations/google-calendar/*`)
- [x] Frontend `NotificationCenter` header bell dropdown, `useChatSocket` real-time notification listener, `NotificationSettingsPanel` (`/settings/notifications`), `public/sw.js` push worker, `GoogleCalendarCard`, and `HeaderBar` (`Phase 8`)
- [x] Shared Notification/Calendar contracts (`37` synced files, `0` semantic diffs), backend (`25` files / `131` tests) & frontend (`33` files / `49` tests) Vitest suites + Prettier/ESLint/tsc/build passing

### Phase 9: Billing & Polish
- [x] `Plan` and `Subscription` Prisma models + migration `20261205051651_add_billing_plans_and_subscriptions` applied (`8` total migrations up to date) + idempotent `db:seed` defaults (`free`, `pro`, `enterprise`)
- [x] Backend Stripe billing (`billing-helpers.ts`, `billing.service.ts`, `billing.controller.ts`, `routes/billing.ts`), raw-body webhook signature verification (`checkout.session.completed`, `customer.subscription.created/updated/deleted`, `invoice.paid`), and `requirePlanQuota` middleware (`402 PLAN_LIMIT_REACHED`) on member invites, channels, CRM leads, and KB pages
- [x] Zero-dep OpenAPI 3.1 JSON specification generated from Zod validators (`backend/src/docs/zod-to-openapi.ts`, `openapi.ts`) + Helmet CSP-safe HTML explorer (`GET /api/v1/docs`, `GET /api/v1/docs/openapi.json`)
- [x] Frontend `PricingPage` (`/pricing`), `BillingSettingsPanel` (`/settings/billing`), global `UpgradePromptModal` via `useBillingStore` + `api-client.ts`, `ErrorBoundary`, mobile drawer (`Sidebar` + `HeaderBar`), `system`/`dark`/`light` live theme sync, `useKeyboardShortcuts` (`Ctrl+/`, `Alt+1..8`), `OnboardingTourModal`, and Vite `vendor-editor` bundle splitting
- [x] `docs/SECURITY_CHECKLIST.md` (OWASP Top 10 audit) & `docs/API_AND_BUNDLE.md`
- [x] Shared billing contracts (`40` synced files, `0` semantic diffs), backend (`26` files / `139` tests), frontend Vitest (`39` files / `56` tests), Playwright Chromium E2E (`3` passed), Prettier/ESLint/tsc/build all verified cleanly

### Phase 10: Launch
- [x] Production rate limiting (`RedisRateLimitStore` prefix `tf:ratelimit:*`, `trust proxy` hop setting, tiered `apiRateLimiter` / `authRateLimiter` / `writeRateLimiter`) and `env.ts` production checks (`DATABASE_URL`, `REDIS_URL`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`)
- [x] Zero-dependency Sentry Envelope telemetry hooks (`backend/src/lib/monitoring.ts`, `frontend/src/lib/telemetry.ts`, `ErrorBoundary`), Railway `preDeployCommand` (`prisma migrate deploy`), non-root `USER node` Dockerfile, and Node 22 ESM fix (`web-push.service.ts`)
- [x] Public SaaS Landing Page (`/` with interactive module preview showcase & per-workspace pricing), Privacy Policy (`/privacy`), and Terms of Service (`/terms`)
- [x] Launch Feedback capture (`Feedback` Prisma model + `20261205064958_add_feedback`, `POST/GET /api/v1/feedback`, `FeedbackModal` in `HeaderBar`)
- [x] `100`-user concurrent load test (`backend/scripts/load-test.ts`: `500` requests across `100` workers in `907ms`, `551.27 req/s`, `0` errors), PostgreSQL backup scripts (`scripts/backup-db.sh` / `.ps1`), and `docs/PRODUCTION_RUNBOOK.md`
- [x] Shared parity (`43` files, `0` diffs), backend (`28` files / `144` tests), frontend Vitest (`41` files / `59` tests), Playwright E2E (`4` passed), and all builds verified cleanly
- [ ] External cloud service provisioning, custom domain DNS/SSL, provider PITR backups, and public launch posts (`Product Hunt` / `Hacker News` / `X`) — awaiting production credentials (Blocker #2)

### v1 Follow-Up Polish & Demo Hardening (Completed 2026-12-06)
- [x] `Design.md` dashboard alignment (`Card`, `Badge`, module sidebar icons, Bklit charts, refreshed `frontend/public/previews/*`)
- [x] Chatwoot-style marketing landing page (`SiteNavbar`, `ProductShowcase`, interactive color-coded bands), interactive `Archify` `#x-factors` diagram, and light-palette editorial footer (`site-footer.tsx`)
- [x] Custom `Forged TF Keystone + Diamond Spark` SVG emblem suite (`frontend/src/components/ui/brand-logos.tsx`, `brand-logos.test.tsx`, `public/favicon.svg`) across navbar, auth pages, workspace bar, and footer (`44` FE test files / `65` tests, `28` BE test files / `144` tests green)
- [x] Rich `Acme Cloud HQ` demo company seed (`backend/prisma/seed-company.ts`) + dev-gated onboarding (`workspace.service.ts`)

### v2 Self-Hosted Workspace & AI Connector Roadmap (Locked Plan — Phases 0–9)
- [ ] Phase 0: Git baseline, shared contract parity script, `Architecture.md` sign-off, Keycloak RFC 8707 & Garage S3 prototype spike (Early Technical Gate)
- [ ] Phase 1: `ActorContext` for HTTP/MCP/Worker, transactional scoped Prisma repositories, service-layer RBAC checks & `AuditEvent` trail
- [ ] Phase 2: Bundled Keycloak realm/clients, `AuthIdentity` + single-use activation links, complete Clerk removal, MFA/password lifecycle
- [ ] Phase 3: Standalone runtime (`worker.ts` split, `/api/v1/config`, Caddy TLS gateway, Garage S3 + `StoredFile`, optional SMTP, quota-free self-hosted billing)
- [ ] Phase 4: Client-idempotent messages (`clientMessageId`), shared Redis presence, PostgreSQL full-text search, & live channel eviction
- [ ] Phase 5: Slack ZIP import wizard (`ImportJob` / `ImportMapping`, safe archive checks, inactive author records, resumable worker & missing-file audit report)
- [ ] Phase 6: OAuth-protected `/mcp` (Streamable HTTP + discovery), `@teamforge/mcp-bridge` local stdio CLI, AI Connections UI, bounded read tools, dual HR consent & anonymized review masking
- [ ] Phase 7: Human-approved `ActionProposal` workflows (leave approval, onboarding, chat, leads, KB drafts), `15m` expiry, optimistic record versions, transactional `OutboxEvent` & audit UI
- [ ] Phase 8: Production Kubernetes Helm chart (HA API replicas, separate workers, migration job, PVs, NetworkPolicies, Prometheus `/metrics`, full backup/restore drill)
- [ ] Phase 9: Combined Beta qualification across Compose & Kubernetes (`100` / `500` concurrent authenticated load tests, `< 200ms` chat p95, `< 500ms` API p95)

---

## Environment & Credentials Checklist

| Service | Account Created | Key/Secret in .env | Tested |
|---|---|---|---|
| Clerk | [x] | [x] | [x] |
| PostgreSQL (Neon) | [ ] | [ ] | [ ] |
| Redis (Upstash) | [ ] | [ ] | [ ] |
| AWS S3 | [ ] | [ ] | [ ] |
| Resend | [ ] | [ ] | [ ] |
| Stripe | [ ] | [ ] | [ ] |
| Google Calendar API | [ ] | [ ] | [ ] |
| Vercel | [ ] | [ ] | [ ] |
| Railway | [ ] | [ ] | [ ] |

---

## Key Links

| Resource | URL |
|---|---|
| GitHub Repo | https://github.com/Shubhamdas27/TeamForge.git |
| Production (Web) | — |
| Production (API) | — |
| Staging (Web) | — |
| Staging (API) | — |
| Clerk Dashboard | — |
| Stripe Dashboard | — |
| Neon Dashboard | — |
| Vercel Dashboard | — |

---

## Notes

- All Phase 0 / M1 automated checks (`build`, `typecheck`, `lint`, `format:check`, `test`) pass locally across standalone `frontend/` and `backend/`.
- Historical pre-M1 note: prior to M1 separation, the repository used Turborepo (`pnpm turbo run ...` / `pnpm -r --workspace-concurrency=1 run <script>`) across `packages/shared`, `apps/api`, and `apps/web`; scripts now run directly inside `frontend/` and `backend/`.
