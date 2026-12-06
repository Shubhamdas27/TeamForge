# TeamForge OpenAPI Documentation & Bundle Report

## OpenAPI 3.1 API Documentation

- **Interactive API Explorer:** `GET /api/v1/docs` (HTML + standalone `docs.css` and `docs.js` served under strict `'self'` CSP with no inline scripts).
- **OpenAPI 3.1.0 Specification JSON:** `GET /api/v1/docs/openapi.json` (dynamically generated from TeamForge shared Zod validators across System, Workspaces, Members & RBAC, Team Chat, HR Portal, CRM Leads, Knowledge Base, Analytics Dashboard, Notifications, and Billing).
- **Implementation:** `backend/src/docs/zod-to-openapi.ts`, `backend/src/docs/openapi.ts`, `backend/src/routes/docs.ts`.

## Billing & Quota Endpoints

- `GET /api/v1/billing/subscription`: Workspace active plan, live usage counts (`members`, `channels`, `leads`, `pages`), available plans, and recent invoices.
- `POST /api/v1/billing/checkout`: Creates Stripe Subscription Checkout session (or performs local demo plan switch when `STRIPE_SECRET_KEY` / price IDs are unconfigured). Requires `PERMISSIONS.WORKSPACE_BILLING`.
- `POST /api/v1/billing/portal`: Creates Stripe Customer Billing Portal session URL (`{ mode: 'stripe' | 'unavailable', portalUrl }`). Requires `PERMISSIONS.WORKSPACE_BILLING`.
- `POST /api/v1/billing/webhook`: Verifies `stripe-signature` via `stripe.webhooks.constructEvent` against captured raw request body (`getRawBody(req)`) and processes `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, and `invoice.paid`.
- **Quota Enforcement Middleware (`requirePlanQuota`):** Enforces plan resource caps on `POST /api/v1/members/invite`, `POST /api/v1/channels`, `POST /api/v1/leads`, and `POST /api/v1/pages`, returning HTTP `402` with `ERROR_CODES.PLAN_LIMIT_REACHED` (`PlanLimitDetailsDto`) which triggers the frontend global `<UpgradePromptModal />`.

## Frontend Bundle Splitting (`frontend/vite.config.ts`)

Route-based `React.lazy` splitting combined with `manualChunks` (`vendor-react-dom`, `vendor-react`, `vendor-router`, `vendor-clerk`, `vendor-data`, `vendor-ui`, `vendor-d3`, `vendor-charts`, `vendor-editor`, `vendor-utils`) isolates heavy rich-text (`@tiptap`/`prosemirror`) and charting (`recharts`/`d3`) dependencies from core navigation and page chunks.

Measured production Vite build output (`vite build`, `dist/`):
- `dist/assets/index-*.css`: `39.66 kB` (`7.58 kB` gzip)
- `dist/assets/index-*.js` (app shell entry): `117.23 kB` (`31.89 kB` gzip)
- `dist/assets/pricing-page-*.js`: `2.41 kB` (`1.22 kB` gzip)
- `dist/assets/settings-page-*.js`: `19.69 kB` (`5.42 kB` gzip)
- `dist/assets/chat-page-*.js`: `26.73 kB` (`7.39 kB` gzip)
- `dist/assets/dashboard-page-*.js`: `30.19 kB` (`7.69 kB` gzip)
- `dist/assets/kb-page-*.js`: `39.11 kB` (`10.51 kB` gzip)
- `dist/assets/leads-page-*.js`: `57.65 kB` (`13.56 kB` gzip)
- `dist/assets/hr-page-*.js`: `76.94 kB` (`16.16 kB` gzip)
- `dist/assets/vendor-editor-*.js`: `450.57 kB` (`143.02 kB` gzip — lazy-loaded on Knowledge Base routes)
- `dist/assets/vendor-charts-*.js`: `421.45 kB` (`115.89 kB` gzip — lazy-loaded on Analytics routes)
