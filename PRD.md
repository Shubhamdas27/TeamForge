# PRD — TeamForge

## What to build

**TeamForge** is a multi-tenant SaaS platform that unifies team communication, HR management, lead tracking, and internal knowledge sharing into a single workspace. Organizations of any size (5–500+) create isolated workspaces where employees collaborate via real-time chat, manage leave and attendance, track leads through a pipeline, and publish internal documentation — all governed by a flexible, multi-hierarchical role system.

**Core problem:** Teams today juggle Slack for chat, BambooHR for leave, HubSpot for leads, and Notion for docs. Context-switching between tools kills productivity, fragments data, and makes cross-team visibility nearly impossible. TeamForge consolidates these into one coherent product.

**Success criteria (v1 launch):**
- A workspace admin can onboard a 20-person team in under 10 minutes
- Real-time chat delivers messages in < 200ms (p95)
- An employee can request leave and get manager approval without leaving the app
- A sales team can move leads through a Kanban pipeline with full activity history
- Role-based dashboards surface the right data to the right people automatically

---

## Target users

- **Primary:** Small-to-mid company operators (founders, HR managers, team leads) who need one tool instead of five. Semi-technical, comfortable with SaaS products.
- **Secondary:** Individual employees who use the app daily for chat, leave requests, and finding internal documentation.
- **Tertiary:** Sales/BD teams using the leads pipeline module.
- **Gap:** Existing tools are either chat-only (Slack), HR-only (BambooHR/Keka), or CRM-only (HubSpot). No single product combines real-time team chat with HR portal features, lead management, and internal knowledge base at an affordable price for small teams.

---

## Features

### MVP (v1)

#### 1. Multi-Tenant Workspaces
- [ ] Workspace creation with unique slug (e.g., `teamforge.app/acme`)
- [ ] Shared PostgreSQL database with `workspace_id` row-level isolation
- [ ] Workspace settings (name, logo, timezone, default leave policy)
- [ ] Invite members via email link or bulk invite
- [ ] Free tier + paid plans via Stripe (per-workspace flat monthly)

#### 2. Multi-Hierarchical Team Structure
- [ ] Unlimited nesting: Company → Department → Team → Sub-team
- [ ] Tree-view sidebar for navigating hierarchy
- [ ] Team CRUD (create, rename, archive, delete)
- [ ] Member assignment to teams (a user can belong to multiple teams)

#### 3. Roles & Permissions
- [ ] Predefined roles: Super Admin, Admin, Manager, Member, Viewer
- [ ] Custom role creation with granular permission matrix
- [ ] Permissions: manage members, create sub-teams, assign roles, view analytics, manage leave, access billing
- [ ] Role inheritance down the hierarchy (Manager of "Engineering" manages all sub-teams)

#### 4. Real-Time Chat (Slack-like)
- [ ] Public channels (anyone in workspace can join)
- [ ] Private channels (invite-only)
- [ ] Direct messages (1:1)
- [ ] Group DMs (small group, no channel structure)
- [ ] Auto-created channel per team/department (e.g., #marketing)
- [ ] Threaded replies within channels
- [ ] File sharing (images, docs, PDFs) — uploaded to S3
- [ ] Message reactions (emoji picker)
- [ ] Message editing & deletion (with "edited" indicator)
- [ ] @mentions (users, roles, @channel, @here)
- [ ] Pinned messages per channel
- [ ] Full-text message search
- [ ] Unread indicators and read receipts
- [ ] Real-time delivery via Socket.io (WebSocket)

#### 5. HR Portal
- [ ] Employee profile (name, email, phone, department, role, join date, avatar)
- [ ] Configurable leave types per workspace (sick, vacation, personal, parental, etc.)
- [ ] Leave balance tracking (allocated / used / remaining per type per year)
- [ ] Leave request → Manager approval → HR notification workflow
- [ ] Holiday calendar (company-wide + regional, admin-configurable)
- [ ] Attendance / daily check-in tracking (clock in/out, total hours)
- [ ] Payroll information display (salary, deductions, net — read-only, admin-entered)
- [ ] Performance review cycles (self-review, manager review, 360 feedback)
- [ ] Onboarding checklists for new hires (admin-created templates)

#### 6. Leads Pipeline (CRM-lite)
- [ ] Kanban board with configurable stages (New → Contacted → Qualified → Proposal → Won/Lost)
- [ ] Lead card: name, email, phone, company, source, custom fields
- [ ] Lead assignment to team members
- [ ] Activity log per lead (notes, calls, emails, status changes)
- [ ] Lead scoring (configurable rules or manual)
- [ ] CSV import/export
- [ ] Pipeline-level analytics (conversion rates, avg time per stage)

#### 7. Knowledge Base / Content
- [ ] Wiki-style pages scoped to teams or workspace-wide
- [ ] Rich text editor (bold, lists, headings, code blocks, tables)
- [ ] Markdown support (render + raw edit toggle)
- [ ] File/image embedding within content
- [ ] Version history with diff view
- [ ] Comments on pages
- [ ] Template system (reusable document templates)
- [ ] Publishing workflow: Draft → In Review → Published
- [ ] Internal announcements (pinned to workspace or team)

#### 8. Dashboard & Analytics
- [ ] Role-based views (Admin → all data, Manager → team data, Member → personal data)
- [ ] Widgets: team overview, leave summary, leads pipeline, activity feed, attendance stats, revenue metrics, task completion
- [ ] Custom widgets (admin-configurable dashboard cards)
- [ ] Date-range filtering and drill-down

#### 9. Notifications
- [ ] In-app notification center (bell icon, unread count, mark as read)
- [ ] Email notifications (configurable per event type: chat mention, leave approval, lead assignment)
- [ ] Browser push notifications (opt-in)

#### 10. Google Calendar Sync
- [ ] Sync company holidays and approved leaves to Google Calendar
- [ ] OAuth2 integration via Google Calendar API

---

### Out of scope (v1)

- Mobile native apps (React Native) — planned for v2, PWA covers mobile for v1
- Video/audio calls — use external tools (Zoom/Meet links in chat)
- Multi-language (i18n) — English only for v1
- AI features (smart replies, auto-categorization)
- Zapier / webhook integrations — API-first approach planned for v2
- Advanced reporting / BI dashboards (export to CSV suffices for v1)
- SSO / SAML (Clerk supports it, but not configured in v1)
- Audit logging (planned for v2)
- Mobile push notifications (planned with native apps)
- Advanced payroll (auto-calculation, tax integration) — v1 is display-only

---

## Non-functional requirements

| Requirement | Target |
|---|---|
| Chat latency (p95) | < 200ms |
| Page load (LCP) | < 2.5s |
| API response (p95) | < 500ms |
| Uptime | 99.5% |
| Concurrent users per workspace | 500+ |
| Max workspaces (initial) | 1,000 |
| Data retention | Unlimited (paid), 90 days (free) |
| Browser support | Chrome, Firefox, Safari, Edge (latest 2 versions) |
| Accessibility | WCAG 2.1 AA |

---

## Key metrics to track

- **Activation:** % of workspaces that send 10+ messages in first 7 days
- **Retention:** Weekly active users (WAU) per workspace
- **Engagement:** Messages sent/day, leave requests/month, leads created/month
- **Conversion:** Free → paid conversion rate

---

## v2 Roadmap — AI Connector + Self-Hosted VPC Workspace

### 1. Product Outcome
Organizations deploy **TeamForge** directly inside their own VPC (Docker Compose or Kubernetes Helm) with **no mandatory third-party SaaS accounts** for core operation, import historical data safely from Slack, and connect preferred MCP-compatible AI tools (Claude, ChatGPT, Cursor, VS Code) to read scoped workspace context and execute changes only after human confirmation in TeamForge.

### 2. Core v2 Capabilities
- **Bundled Identity (`Keycloak`):** Replace external Clerk dependency cleanly with bundled Keycloak (OIDC PKCE, password management, reset, MFA, WebAuthn/TOTP), provider-agnostic `AuthIdentity`, admin-issued single-use activation links, and zero silent email auto-linking.
- **Bundled Storage & Background Runtime (`Garage S3` + Worker Split):** Bundle Garage as private S3-compatible storage (with optional custom S3 endpoint override), Caddy TLS reverse proxy for Compose, and a dedicated background worker process (`worker.ts`) separate from API replicas. Optional SMTP, Google Calendar, Web Push, Sentry, and cloud AI remain clean opt-ins. Quota walls and Stripe billing prompts are disabled in self-hosted mode.
- **Chat Reliability & Search:** Client idempotency keys (`clientMessageId`), Socket reconnect delta & unread sync, Redis-backed multi-instance presence, PostgreSQL full-text search across chat and KB, and immediate room/download revocation on channel removal.
- **Slack ZIP Migration Wizard:** Upload ZIP → inspect → map users/channels → dry-run preview → background resumable import (`ImportJob`, `ImportMapping`) → audit report. Preserves channels, DMs, threads, reactions, timestamps, and valid assets; creates imported users as inactive until activated; transparently flags unavailable external Slack file URLs.
- **MCP AI Connector (`/mcp` + `@teamforge/mcp-bridge`):** Remote OAuth-protected Streamable HTTP endpoint plus local stdio CLI bridge using OS keychain tokens. Enforces `Current Permissions ∩ Grant Scopes ∩ Workspace Policy` per user/client/workspace, requires dual admin + member opt-in for payroll & individual reviews, keeps anonymous review authors permanently masked, and surfaces structured reads across modules.
- **Human-Approved AI Actions (`ActionProposal` + `AuditEvent`):** AI tools create typed `15`-minute expiring proposals for leave approve/reject, onboarding assign/complete, chat messages/replies, CRM leads CRUD/stage moves, and KB drafts. Confirmation requires the initiating user's authenticated browser session and passes atomic version, permission, and idempotency checks. Destructive admin actions (payroll edits, member removals, role edits, billing, workspace deletion) remain excluded.

### 3. v2 Beta Non-Functional & Qualification Targets

| Requirement | Target |
|---|---|
| Deployment formats | Docker Compose (Caddy TLS + Garage) & Kubernetes Helm (HA API + Workers + PVs + NetworkPolicy) |
| External SaaS dependency | Zero mandatory third-party accounts for core operation |
| Authenticated load capacity | `100` concurrent users (Compose host) / `500` concurrent users (Kubernetes cluster) |
| Chat message delivery (p95) | `< 200ms` under declared reference workload |
| Ordinary API reads (p95) | `< 500ms` under declared reference workload |
| Security & Isolation gates | Cross-workspace, private-channel, sensitive-HR opt-in, token revocation, and proposal replay tests green |
| Operational readiness | Verified end-to-end backup & restore drill (PostgreSQL + Keycloak + Garage S3) |
- **NPS:** Quarterly user satisfaction survey
