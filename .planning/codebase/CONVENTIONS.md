# Code Conventions

## Sources of truth

- Repository-wide behavioural and coding rules are in `AGENTS.md`, `claude.md`, and `Rules.md`.
- `Rules.md` is aspirational as well as prescriptive. The patterns below describe the code currently in use, with deviations called out explicitly.
- Both applications are TypeScript ESM projects with strict compiler settings: `frontend/tsconfig.json` and `backend/tsconfig.json` enable `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`.

## Naming, exports, and imports

- Authored filenames are predominantly kebab case. React component functions use PascalCase, for example `DashboardPage` in `frontend/src/app/dashboard/dashboard-page.tsx`; hooks begin with `use`, for example `useWorkspaceApi` in `frontend/src/hooks/use-workspace-api.ts`.
- Object shapes use interfaces and unions/utilities use types, e.g. `ApiRequestOptions` in `frontend/src/lib/api-client.ts` and `WorkspaceRouterDeps` in `backend/src/routes/workspaces.ts`.
- Frontend code imports source through the `@/*` alias configured in `frontend/tsconfig.json` and `frontend/vite.config.ts`. Backend source uses relative ESM imports with the emitted `.js` suffix, such as `../services/workspace.service.js` in `backend/src/controllers/workspace.controller.ts`.
- Shared domain modules expose barrels: `frontend/src/components/{billing,chat,dashboard,hr,kb,leads,...}/index.ts` and `backend/src/shared/{constants,types,validators}/index.ts` are representative examples.
- The authored application code generally uses named exports. The 55 frontend default exports found by static scan are concentrated in vendored/registry-style code beneath `frontend/src/components/charts/primitives/` and `frontend/src/components/motion/`, not in the feature routes or backend.
- `frontend/eslint.config.js` and `backend/eslint.config.js` enforce type-only imports, ban explicit `any`, and permit underscore-prefixed unused arguments. The frontend adds React Hooks and React Refresh rules. The charts/motion registry files have a deliberate, broad lint exception because their animation/SVG implementation needs unsafe/dynamic operations.

## Frontend patterns

- Feature routes live under `frontend/src/app/`, while reusable feature UI lives under `frontend/src/components/<domain>/`. `frontend/src/app/dashboard/dashboard-page.tsx` composes cards, charts, and queries rather than making HTTP calls itself.
- Server state is normally accessed through TanStack Query hooks in `frontend/src/hooks/`; query hooks call `useWorkspaceApi` (`frontend/src/hooks/use-workspace-api.ts`) to obtain a Clerk token and the active-workspace header.
- Client UI state is grouped into Zustand domain stores. `frontend/src/stores/ui-store.ts` is the reference: it declares a `UiState` interface, exposes named setters/toggles, and persists a small selected subset under `teamforge-ui-state`.
- API transport is centralized in `frontend/src/lib/api-client.ts`. It builds bearer and `x-workspace-id` headers, unwraps the `{ success, data, meta? }` envelope, throws `ApiClientError`, and opens the billing prompt for `PLAN_LIMIT_REACHED` responses.
- Components use Tailwind class strings and the `cn()` merger (`frontend/src/utils/cn.ts`) for conditionals. Design token classes such as `bg-surface`, `text-secondary`, and `border-outline` appear throughout `dashboard-page.tsx`; source components do not generally introduce inline styles.
- Zod schemas and inferred input types are colocated under `frontend/src/shared/validators/`, e.g. `workspace.ts`. The same validators/constants are mirrored in `backend/src/shared/`, as required by `AGENTS.md`.

## Backend patterns

- The intended request sequence is visible in `backend/src/app.ts`: Helmet, CORS, API rate limit, upload/raw body handling, JSON parsing, pino HTTP logging, versioned router, 404 middleware, and global error middleware.
- Routes compose authentication, tenant context, permission checks, Zod validation, and a controller. `backend/src/routes/workspaces.ts` is the clearest example; tenant-scoped endpoints add `requireTenant` and `requirePermission` before `asyncHandler`.
- Controllers obtain request context through helpers, call service functions, and send response envelopes. `backend/src/controllers/workspace.controller.ts` uses `sendSuccess()` and forwards errors to `next`.
- Services own Prisma access and business rules. `backend/src/services/workspace.service.ts` demonstrates DTO conversion, soft-delete filtering, transactions, and typed errors. Direct Prisma usage was not observed in the representative route/controller inspected.
- Validation is reusable middleware: `backend/src/middleware/validate.ts` calls Zod `safeParse` for params/query/body and converts failures into `ValidationError` (HTTP 422).
- Errors use the `AppError` hierarchy from `backend/src/utils/errors.ts`. `backend/src/middleware/error.ts` serializes expected errors and known Prisma errors into the standard error envelope; unknown errors are structured-logged and reported to monitoring.
- `backend/src/utils/response.ts` provides the standard success and paginated response shapes instead of route-local JSON formatting.

## Conformance notes and deviations

- The strict `no-explicit-any` rule is effective in authored code; a lexical scan for the word `any` only found prose, property names, and Vitest's `expect.any`, not an explicit `any` type.
- The "one component/file around 200 lines" guideline is substantially exceeded in working code. Examples include `frontend/src/app/marketing/chatwoot-sections.tsx` (1,249 lines), `frontend/src/components/hr/payroll-panel.tsx` (558), `frontend/src/components/leads/lead-detail-drawer.tsx` (510), `backend/src/services/leads.service.ts` (1,063), `backend/src/services/hr.service.ts` (873), and `backend/src/services/pages.service.ts` (844). These are high-value candidates for future decomposition, but should not be refactored incidentally.
- Controller functions manually use `try/catch` while also being passed to `asyncHandler`, as in `backend/src/controllers/workspace.controller.ts`. This is consistent across the inspected controllers but duplicates async-error handling responsibilities.
- The project rules prefer no default exports except framework-required route pages. The default-export exceptions are isolated to third-party-like chart and motion primitives; this boundary is documented and lint-relaxed rather than silently ignored.
- Formatting is governed by Prettier in each app (`format` and `format:check` scripts); CI runs format, lint, typecheck, tests, and build from `.github/workflows/ci.yml`.

## Practical implementation checklist

1. Put API shapes/Zod validators in the mirrored shared folders before consuming them.
2. For a tenant-scoped backend endpoint, use authentication, tenant resolution, permission enforcement, Zod validation, controller, then service/Prisma—matching `backend/src/routes/workspaces.ts`.
3. For frontend server state, add a domain query/mutation hook rather than fetch inside a component; call it from the page/component and keep UI-only state in the relevant Zustand store.
4. Return the established response envelope and throw typed `AppError` subclasses; never expose raw database errors.
5. Add a colocated Vitest file and run format, lint, typecheck, test, and build for the application changed.
