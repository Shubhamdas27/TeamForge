# Codebase Concerns

## Assessment scope

This is a source-level assessment of the TeamForge frontend and backend against `PRD.md`, `Architecture.md`, `Rules.md`, and the Phase 10 launch claims. It identifies concrete risks and requirement gaps; it does not assert that a vulnerability is exploitable without a deployed environment and adversarial test.

## High-priority concerns

### 1. Google OAuth tokens are stored as plaintext database fields

- **Severity:** High — credential exposure / compliance risk.
- **Evidence:** `GoogleCalendarConnection` defines `accessToken` and `refreshToken` as `String @db.Text` in `backend/prisma/schema.prisma`. `backend/src/services/google-calendar.service.ts` writes Google token values directly in `handleGoogleCalendarOAuthCallback()` and reads the refresh token directly during token refresh. A repository-wide search finds no encryption/decryption or KMS implementation.
- **Why it matters:** A database dump, read-only database compromise, or overly broad support access yields reusable Google refresh tokens. This conflicts with the statement in `frontend/src/app/marketing/legal-pages.tsx` that integration tokens are encrypted.
- **Recommended direction:** Encrypt tokens at rest with envelope encryption (KMS/Vault or an application-managed, rotated data-encryption key), migrate existing values, restrict database access, and amend legal copy until encryption is actually present.

### 2. Tenant isolation is implemented by convention, not by the advertised automatic guard

- **Severity:** High — future cross-tenant data exposure risk.
- **Evidence:** `backend/src/middleware/tenant.ts` validates membership and attaches a tenant-scoped Prisma extension to `req`. `backend/src/lib/request-context.ts` exposes `getRequestDb()`, but the production services import and use the global `prisma` client directly; no production caller of `getRequestDb()` exists. Examples include `backend/src/services/message.service.ts`, `backend/src/services/hr.service.ts`, `backend/src/services/pages.service.ts`, and `backend/src/services/leads.service.ts`. PostgreSQL migrations define `workspace_id` foreign keys and indexes but no database row-level-security policies.
- **Why it matters:** Current service queries generally include `workspaceId`, which is good, and route middleware validates membership. But the important protection is duplicated by hand in every query. A future query that omits the predicate will bypass the unused tenant client; a DB-native backstop does not exist.
- **Recommended direction:** Choose one enforceable approach: migrate services to a request-scoped tenant client and test it end-to-end, or make explicit workspace predicates a required repository abstraction/lint rule. Consider PostgreSQL RLS for defense in depth if the Prisma connection model can safely set per-request tenant context. Add cross-workspace integration tests for every sensitive module.

### 3. Hierarchical role inheritance in the PRD is not represented in the data model

- **Severity:** High — core product-requirement gap.
- **Evidence:** `PRD.md` requires role inheritance down the team hierarchy. `Member` in `backend/prisma/schema.prisma` has exactly one workspace-level `roleId`; `TeamMember` contains only `workspaceId`, `teamId`, and `memberId`, with no team role, assignment, or inherited-permission representation. `backend/src/middleware/permissions.ts` checks only the workspace member role. The team tree in `backend/src/services/team.service.ts` models nesting but does not resolve permissions through ancestors.
- **Why it matters:** The app supports nested teams and workspace RBAC, but it cannot express “Manager of Engineering manages all Engineering sub-teams” while retaining a lesser role elsewhere. This is not a UI omission; it needs a schema and authorization-model decision.
- **Recommended direction:** Before marketing this capability, design a team-scoped role-assignment model plus deterministic inheritance/override semantics, then add authorization tests covering ancestors, descendants, multiple team memberships, and conflicting assignments.

### 4. Production provisioning and backup verification remain launch blockers

- **Severity:** High — availability and recoverability risk.
- **Evidence:** `Phases.md` leaves Phase 10 production environment setup and database backups unchecked. `docs/PRODUCTION_RUNBOOK.md` is a solid checklist, but explicitly requires unperformed Neon PITR, Upstash, Railway, Vercel, DNS/SSL, Clerk, Stripe, Resend, VAPID, and Google OAuth setup. `docker-compose.yml` is local development infrastructure only.
- **Why it matters:** The application is implemented and tested locally, but there is no evidence in this workspace of a live, recoverable, monitored production deployment or a tested restore.
- **Recommended direction:** Treat the runbook as the release gate: provision least-privilege production accounts, verify all webhooks and CORS over the real domain, enable PITR, perform a restore drill, and record the results outside the repository's secrets.

## Medium-priority concerns

### 5. File access policy depends on external S3 bucket configuration

- **Severity:** Medium — potential attachment disclosure.
- **Evidence:** `backend/src/services/upload.service.ts` issues a presigned PUT but returns a permanent-looking direct object URL, `https://{bucket}.s3.{region}.amazonaws.com/{key}`, as `publicUrl`. There is no S3 download presigning or application authorization check for the S3 path. The local fallback is better scoped: `backend/src/routes/uploads.ts` and `readLocalUpload()` enforce tenant context or a signed URL.
- **Why it matters:** If the production bucket permits direct reads, possession or guessing of an object URL bypasses channel and workspace checks. Correct behavior therefore depends on bucket policy rather than a consistently enforced application contract.
- **Recommended direction:** Keep the bucket private, return short-lived presigned GET URLs only after channel/page authorization, set safe response headers, and add an integration test that an unauthorized workspace cannot download an attachment.

### 6. "Full-text" search will not scale as described

- **Severity:** Medium — growing-workspace performance risk.
- **Evidence:** `searchWorkspaceMessages()` in `backend/src/services/message.service.ts` and `searchPages()` in `backend/src/services/pages.service.ts` use Prisma `contains` with case-insensitive matching. The Prisma schema and migrations do not define PostgreSQL full-text (`tsvector`/GIN) indexes.
- **Why it matters:** These queries work functionally but tend toward scans as messages/pages grow, threatening the PRD's search and API latency targets.
- **Recommended direction:** Measure representative datasets, then add an indexed PostgreSQL search strategy (full-text or trigram, depending on desired matching/ranking) with tenant predicates and pagination.

### 7. Dashboard data can stay stale for the full cache TTL

- **Severity:** Medium — misleading analytics / weak "live" behavior.
- **Evidence:** `backend/src/services/dashboard.service.ts` serves Redis-cached dashboard payloads. `backend/src/services/dashboard-cache.service.ts` uses a five-minute TTL and invalidates with `KEYS`. `invalidateWorkspaceDashboardCache()` is only called from `backend/src/services/dashboard-widgets.service.ts`, not from chat, HR, lead, or attendance mutations.
- **Why it matters:** A newly approved leave, moved lead, message, or attendance entry may not reach a normal dashboard request for five minutes; `KEYS` is also a blocking Redis command at larger key counts.
- **Recommended direction:** Invalidate relevant workspace dashboards after mutations or use versioned cache keys/event-driven invalidation; replace `KEYS` with `SCAN` if pattern deletion remains necessary.

### 8. E2E tests exist but are not a CI release gate

- **Severity:** Medium — production regression risk.
- **Evidence:** `frontend/e2e/critical-flows.spec.ts` and `frontend/playwright.config.ts` exist, but `frontend/package.json` defines no E2E script and `.github/workflows/ci.yml` runs only format, lint, typecheck, Vitest, and build. The present browser flows exercise public/auth rendering with mocked API health; they do not run authenticated backend flows such as sending a message, requesting leave, or moving a lead.
- **Why it matters:** The Phase plan claims E2E coverage of critical flows, but the automated gate cannot catch integration regressions across Clerk, API, database, Socket.io, or billing boundaries.
- **Recommended direction:** Add a deterministic E2E command and CI job using an isolated database/Redis plus test auth, then cover the PRD's critical flows and at least one tenant-bound authorization failure.

### 9. Calendar synchronization is manual-only

- **Severity:** Medium — expectation mismatch.
- **Evidence:** `syncGoogleCalendar()` in `backend/src/services/google-calendar.service.ts` is invoked only through the authenticated `POST /api/v1/integrations/google-calendar/sync` route. No leave approval or holiday mutation calls it, and no scheduler/queue for calendar synchronization exists.
- **Why it matters:** Calendar data will drift unless a user explicitly syncs. Users can reasonably read the PRD's "Sync company holidays and approved leaves" as automatic propagation.
- **Recommended direction:** Either label it as manual sync in product copy or enqueue idempotent synchronization when approved leaves/holidays change, with retry/error visibility.

### 10. Shared contracts are duplicated rather than mechanically shared

- **Severity:** Medium — API-contract drift risk.
- **Evidence:** `frontend/src/shared/` and `backend/src/shared/` have matching paths but are two independently maintained copies. The repository rules require them to stay in sync, yet there is no workspace package, generation step, or parity check in `.github/workflows/ci.yml`.
- **Why it matters:** The current copies compile, but future request/response or Zod changes can silently diverge between apps.
- **Recommended direction:** Extract a versioned shared package/workspace, or add a CI semantic-parity check and make mirrored-contract changes a documented atomic workflow.

## Verified strengths and limits of this assessment

- `pnpm.cmd test` passed in `backend/`: 28 files, 144 tests.
- `pnpm.cmd test` passed in `frontend/`: 43 files, 63 tests.
- The backend has membership validation, RBAC middleware, rate limiting, signed webhook verification, input validation, soft deletion for many key records, and a well-documented production runbook.
- Passing unit/integration tests are not a substitute for tenant-bound database integration, E2E coverage, a deployment verification, backup recovery testing, or an external security assessment.

## Suggested remediation order

1. Encrypt and migrate OAuth tokens; reconcile the privacy claim.
2. Make tenant isolation mechanically enforceable and add cross-tenant tests.
3. Decide whether hierarchical role inheritance is a v1 commitment; design it before adding more team features.
4. Complete and evidence the production/backup release gate.
5. Close the attachment, E2E, cache, search, and manual-sync gaps in planned increments.
