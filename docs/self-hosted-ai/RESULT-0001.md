# Shared-contract baseline result

Accepted by Astra on 2026-12-07. Gemini Hydrogen supplied the checker, fixture tests and focused correction as source text. Astra applied them locally and ran verification. The scripts use Node 22 and the TypeScript compiler already installed with the backend.

| Check | Observed result | Exit |
| --- | --- | --- |
| `node --test scripts/check-shared-contracts.test.mjs` from repository root | 6 passed, 0 failed | 0 |
| `node ../scripts/check-shared-contracts.mjs` from `backend/` | 41 matched, 0 missing, 0 different | 0 |
| Independent file inventory | 41 production TypeScript files on each side, identical relative paths | 0 |
| `pnpm.cmd lint` and `pnpm.cmd typecheck` in each app | Both commands passed in both applications | 0 |

Independent QA caught a false match between two different external package names when one name ended in `.js`. The new fixture initially failed (exit 1), then passed after Gemini limited normalization to relative static module specifiers. This baseline compares file contents after normalizing line endings and those module specifiers. It does not test the API server or prove deployment compatibility.
