# Testing

## Current test stack

- Both applications use Vitest 3. `frontend/vitest.config.ts` runs `src/**/*.test.{ts,tsx}` in JSDOM; `backend/vitest.config.ts` runs `src/**/*.test.ts` in Node.
- Frontend component tests use Testing Library and `@testing-library/user-event`. `frontend/src/test/setup.ts` loads `jest-dom` matchers and supplies no-op `ResizeObserver`, `IntersectionObserver`, `matchMedia`, and canvas context fallbacks.
- Backend HTTP integration tests use Supertest against `createApp()` from `backend/src/app.ts`.
- Browser coverage uses Playwright in `frontend/e2e/critical-flows.spec.ts`, configured by `frontend/playwright.config.ts` to launch Vite on `127.0.0.1:4179` with a blank Clerk publishable key and Chromium.

## Test inventory

| Area | Suites | Examples | What it verifies |
| --- | ---: | --- | --- |
| Frontend Vitest | 43 | `frontend/src/components/chat/message-input.test.tsx`, `frontend/src/app/dashboard/dashboard-page.test.tsx` | Component interaction, page role/permission states, utilities, store and validation behaviour |
| Backend Vitest | 28 | `backend/src/services/hr.service.test.ts`, `backend/src/socket/index.test.ts`, `backend/src/app.test.ts` | Service business rules, middleware, sockets, shared schemas/constants, API boundary behaviour |
| Playwright | 1 spec / 4 flows | `frontend/e2e/critical-flows.spec.ts` | Public/auth redirects, theming, responsive overflow, landing/legal page interactions |

Tests are colocated with their implementation where applicable, matching `Rules.md`: for example `backend/src/services/attendance.service.ts` and `.test.ts`, or `frontend/src/components/chat/message-input.tsx` and `.test.tsx`.

## Test-writing patterns

### Backend unit and service tests

- Service tests mock the Prisma module, normally using `vi.hoisted()` so mocks exist before importing the module under test. See `backend/src/services/attendance.service.test.ts`.
- Tests reset mocks in `beforeEach`, use realistic workspace/member IDs and rows, and assert both useful results and typed failure cases such as `ConflictError`.
- The app integration suite injects authentication/tenant middleware into `createApp()` and asserts status codes plus the API envelope. `backend/src/app.test.ts` covers unauthenticated, permission-denied, invalid-schema, 404, webhook, and documentation responses across modules.
- Socket tests in `backend/src/socket/index.test.ts` exercise handshake authentication, workspace presence, private-channel membership, and typing broadcasts without an external socket server.

### Frontend tests

- Component tests import explicit `describe`, `it`, `expect`, and `vi` from Vitest (globals are disabled), render with Testing Library, and call `cleanup()` after tests where needed. See `frontend/src/components/chat/message-input.test.tsx`.
- Tests mock network/query/auth boundaries rather than invoking a backend. `frontend/src/app/dashboard/dashboard-page.test.tsx` mocks Clerk and domain hooks, then validates role-dependent rendering.
- Interaction tests prefer accessible selectors (`getByRole`, placeholder/name) and `userEvent.setup()`.
- Small pure modules such as `frontend/src/shared/validators/workspace.test.ts`, `frontend/src/components/kb/kb-utils.test.ts`, and `frontend/src/stores/ui-store.test.ts` test schema, transformation, and state behaviours directly.

### Browser tests

- Playwright stubs the health endpoint where it needs deterministic status (`frontend/e2e/critical-flows.spec.ts`) and listens for browser `pageerror` events.
- The current flows concentrate on public/unauthenticated experiences and presentation interactions. There is no authenticated full-stack journey for sending a message, requesting leave, or moving a lead through the real API/database.

## How to run

From each application directory:

```text
pnpm test                 # Vitest
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

Run browser tests from `frontend/` with `pnpm exec playwright test`. The Playwright spec exists but is not exposed as a package script and is not invoked by `.github/workflows/ci.yml`.

On this Windows environment, PowerShell blocks `pnpm.ps1` under the execution policy; `pnpm.cmd test` is the equivalent local invocation without changing policy.

## Verified baseline (mapping run)

- `backend`: `pnpm.cmd test` passed **28 files / 144 tests** in 25.38 seconds.
- `frontend`: a subsequent clean `pnpm.cmd test` run passed **43 files / 63 tests** in 48.57 seconds, including `app-flows.test.tsx` and `landing-page.test.tsx`.
- An earlier mapping run saw two frontend failures in those suites (a missing `Subscription & Usage` text assertion and a landing-page timeout). Because the clean verification passed, treat them as potentially intermittent rather than current failures; investigate if they recur.

## Coverage and quality gaps

- Neither Vitest configuration enables coverage, neither package has a coverage script, and CI does not publish a coverage report. The 70% service / 50% component targets stated in `Rules.md` therefore cannot currently be measured.
- Backend coverage is strongest in `backend/src/services/` (22 test files) plus the broad app integration suite. `backend/src/controllers/`, `routes/`, `jobs/`, `emails/`, `config/`, and `utils/` have no colocated tests; routes/controllers do receive partial indirect coverage through `app.test.ts`.
- Frontend coverage is concentrated in components (36 suites). `frontend/src/lib/`, `utils/`, and `constants/` have no colocated tests; only one hook and one store test exist.
- There are no skipped or todo tests detected under `frontend/src`, `backend/src`, or `frontend/e2e`.
- The frontend suite takes about 49 seconds for 63 tests and includes interaction-heavy UI cases. Monitor the previously observed intermittent timeout before making browser tests an additional hard CI gate.
- CI at `.github/workflows/ci.yml` does correctly run formatting, linting, type checking, unit/integration tests, and builds for both apps. It generates and validates Prisma for the backend, but does not start dependent services or execute Playwright.

## Recommended testing path for future work

1. If the two previously observed frontend failures recur, reproduce them in isolation before changing either product code or test expectations.
2. Add a `test:coverage` script and enforce the documented service/component thresholds once a baseline is agreed.
3. Add an explicit `test:e2e` script and CI job; bring up the required test services or use a supported mocked boundary.
4. Prioritize authenticated critical-flow E2E coverage for chat message delivery, leave request/approval, lead stage transition, and tenant-isolation failure cases.
5. Keep service mocks focused on the Prisma calls each test needs, and add integration coverage when an API contract, permission, or validation path changes.
