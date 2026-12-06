# Rules — TeamForge

> AI coding behavior rules. All agents (human or AI) working on this codebase MUST follow these.

---

## 1. Code Style & Conventions

### TypeScript
- **Strict mode** (`strict: true` in tsconfig). No `any` — use `unknown` + type guards.
- **Interfaces** for object shapes, **types** for unions/intersections/utilities.
- **Named exports** only. No default exports (except route pages if required by framework).
- **Barrel exports** (`index.ts`) in each module folder. Import from the barrel, not deep paths.
- **No enums.** Use `as const` objects with derived types.

### Naming
- Files: `kebab-case.ts` / `kebab-case.tsx`
- Components: `PascalCase` (function name and file name match)
- Hooks: `use-kebab-case.ts` → `useCamelCase()` function
- Variables/functions: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`
- Database columns: `snake_case` (Prisma maps to camelCase in JS)
- API routes: `kebab-case` (`/api/v1/leave-requests`)
- Types/Interfaces: `PascalCase`, prefixed with `I` only if needed to avoid collision

### File organization
- One component per file. No 500-line files — split at ~200 lines.
- Co-locate tests: `button.tsx` → `button.test.tsx` in same folder.
- Co-locate styles if needed: `button.module.css` (but prefer Tailwind utility classes).

---

## 2. Frontend Rules (React + Vite)

### Components
- **Functional components only.** No class components.
- **Props interfaces** declared above the component in the same file.
- Use `React.FC` sparingly — prefer explicit return types.
- Destructure props in the function signature.
- Keep components pure. Side effects go in hooks.

### State
- **Zustand** for global/shared state. One store per domain (auth, chat, ui, hr, leads).
- **React Query (TanStack Query)** for all server state. No `useEffect` for data fetching.
- Local UI state (`useState`) only for things that don't leave the component (dropdowns, modals).
- **Never** store derived data. Compute it.

### Styling
- **Tailwind utility classes** in JSX. No inline `style={}` props in application components and custom wrappers (note: vendored third-party registry primitives under `components/charts/primitives/` and `components/motion/` only use dynamic runtime coordinates/CSS vars when strictly required by animation or SVG layout engines).
- Use `cn()` utility (clsx + tailwind-merge) for conditional classes.
- **shadcn/ui**, **BoardUI**, **Bklit**, and **React Bits** components styled strictly via our `Design.md` tokens (`frontend/src/styles/tokens.css` & `frontend/src/styles/index.css`) — no magic hex values in components.

### Routing
- File-based route structure under `src/app/`.
- Protected routes wrapped in auth check component.
- Lazy-load route pages with `React.lazy()` + `Suspense`.

---

## 3. Backend Rules (Express)

### API design
- RESTful. Plural nouns for resources (`/teams`, not `/team`).
- Always version: `/api/v1/...`
- Return consistent response shape:
  ```json
  { "success": true, "data": { ... } }
  { "success": false, "error": { "code": "NOT_FOUND", "message": "..." } }
  ```
- Pagination: `?page=1&limit=20` → response includes `{ data, meta: { total, page, limit, totalPages } }`
- Use HTTP status codes correctly: 200, 201, 204, 400, 401, 403, 404, 409, 422, 500.

### Middleware order
1. Helmet (security headers)
2. CORS
3. Rate limiter
4. Body parser
5. Clerk auth verification
6. Tenant resolution (`workspace_id`)
7. Route handler
8. Global error handler

### Services pattern
- Routes → Controllers → Services → Prisma
- **No Prisma calls in route handlers.** All DB access goes through service functions.
- Services throw typed errors (e.g., `NotFoundError`, `ForbiddenError`). The error middleware maps them to HTTP responses.

### Validation
- **Zod schemas** for every request body, query, and param.
- Validate in middleware (`validate.ts`) before the handler runs.
- Keep Zod schemas in sync across `backend/src/shared/validators/` and `frontend/src/shared/validators/` — frontend reuses them for form validation.

---

## 4. Database Rules (Prisma + PostgreSQL)

- **Every** tenant-scoped table has a `workspace_id` column, indexed.
- **Soft deletes** (`deleted_at` timestamp) on critical models (Workspace, Member, Channel, Lead, Page). Hard deletes only for ephemeral data (typing indicators, sessions).
- **Timestamps:** Every table has `created_at` and `updated_at` (auto-managed by Prisma).
- **UUIDs** for all primary keys (`@default(uuid())`).
- **Indexes:** Add explicit indexes on foreign keys and commonly filtered columns. Don't rely on Prisma auto-indexing.
- **Migrations:** Always use `prisma migrate dev` with descriptive names. Never use `db push` in production.
- **No raw SQL** unless absolutely necessary (and document why).
- **Seed data** in `prisma/seed.ts` for local development.

---

## 5. Multi-Tenancy Rules

- **Never trust client-provided workspace_id without verifying membership.**
- Prisma middleware MUST enforce `workspace_id` on all queries.
- Cross-tenant queries are forbidden. If needed (admin tooling), use a separate service with explicit override.
- File uploads (S3) are namespaced: `s3://bucket/{workspace_id}/...`
- Redis keys are namespaced: `tf:{workspace_id}:...`

---

## 6. Security Rules

- **No secrets in code.** All secrets in `.env`, loaded via config module.
- **No `console.log` in production.** Use a structured logger (pino or winston).
- **Never return raw Prisma errors to clients.** Map to user-friendly error responses.
- **Rate limit** auth endpoints aggressively (5 req/min).
- **Sanitize** user-generated HTML content (DOMPurify on the backend for knowledge base pages).
- **CSP headers** via Helmet.

---

## 7. Git & Workflow Rules

- **Branch naming:** `feat/short-description`, `fix/short-description`, `chore/short-description`
- **Commit messages:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`)
- **No direct pushes to `main`.** PR-only with at least lint + type check passing.
- **Keep PRs small.** One feature or fix per PR. Max ~400 lines changed.
- **No commented-out code.** Delete it. Git remembers.

---

## 8. Testing Rules

- **Unit tests** for all service functions and utility functions.
- **Integration tests** for API routes (use supertest + test database).
- **Component tests** for complex UI components (Vitest + Testing Library).
- **E2E tests** for critical flows (Playwright): sign-up, send message, request leave, move lead.
- **Minimum coverage target:** 70% for services, 50% for components.
- **Test naming:** `describe('ServiceName')` → `it('should [behavior] when [condition]')`

---

## 9. Performance Rules

- **Lazy load** all route pages.
- **Virtualize** long lists (chat messages, member lists) with `@tanstack/react-virtual`.
- **Debounce** search inputs (300ms).
- **Paginate** all list endpoints. Never return unbounded results.
- **Cache** expensive dashboard queries in Redis (TTL: 5 min).
- **Image optimization:** Generate thumbnails for uploaded images. Serve via CloudFront/CDN.
- **Bundle analysis:** Run `vite-bundle-analyzer` before each release. No single chunk > 200KB.

---

## 10. AI Agent Rules

- **Read before writing.** Always read existing code in the area before making changes.
- **Don't refactor uninstructed code.** Touch only what the task requires.
- **Match existing patterns.** If the codebase uses X pattern, use X pattern.
- **Ask before adding dependencies.** No new npm packages without explicit approval.
- **Run lint + type-check after every change.** Don't hand back broken code.
- **One concern per commit.** Don't mix feature code with formatting changes.
- **Document non-obvious decisions.** A one-line comment explaining "why" saves hours later.
