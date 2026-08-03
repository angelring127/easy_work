# Repository Guidelines

## Project Structure & Module Organization
The app is a Next.js + TypeScript project with App Router.
- `src/app`: route handlers and pages (localized routes under `src/app/[locale]`).
- `src/components`: shared UI and feature widgets (`ui`, `layout`, `schedule`, `auth`).
- `src/features`: feature-scoped components (auth, stores, invites).
- `src/lib`: domain logic (Supabase clients, auth, validation, i18n, schedule utilities).
- `e2e`: Playwright specs, fixtures, page objects, and test setup scripts.
- `supabase/migrations`: SQL migrations for schema and policy changes.
- `public/locales`: translation JSON files (`en`, `ko`, `ja`).

## Build, Test, and Development Commands
- `npm run dev`: run local dev server on `http://localhost:3000`.
- `npm run build`: production build.
- `npm run start`: run built app.
- `npm run lint`: run Next.js ESLint checks.
- `npm run test:e2e`: run all Playwright E2E tests.
- `npm run test:e2e:ui`: run tests in Playwright UI mode.
- `npm run seed:test-users`: seed staging/test users from `.env.test`.
- `npm run cleanup:test-data`: remove generated test data.

## Coding Style & Naming Conventions
Use TypeScript with strict compiler mode enabled in `tsconfig.json`.
- Formatting in codebase: 2-space indentation, semicolons, double quotes.
- Components/hooks: PascalCase for components (`WeekGrid`), `useXxx` for hooks (`useAuth`).
- Files: kebab-case for most files (example: `user-availability-calendar.tsx`).
- Use `@/*` import alias for `src/*` paths.
- Lint with `next/core-web-vitals` + `next/typescript` (`npm run lint`).

## Localization Rules
- All user-facing text must use locale translation keys; do not hardcode strings in pages, components, or API responses.
- When adding or changing messages, update all supported locales (`ko`, `en`, `ja`) together.
- Keep this rule as the default for all future text changes.

## Testing Guidelines
E2E tests use Playwright (`playwright.config.ts`) with specs in `e2e/specs`.
- Naming: `*.spec.ts`, grouped by domain (`01-auth`, `02-stores`, etc.).
- Prefer fixtures/page objects from `e2e/fixtures` and `e2e/pages`.
- Before first run: copy `.env.test.example` to `.env.test`, then seed users.
- Run a focused suite example: `npx playwright test e2e/specs/03-invitations/`.

## Commit & Pull Request Guidelines
Commit history follows mostly conventional prefixes (`feat:`, `fix:`), often with Korean summaries. Keep format: `type: short summary`.
- Keep commits scoped to one change area.
- Reference affected domain when useful (auth, stores, schedule, i18n).
- PRs should include: purpose, key changes, test evidence (`npm run lint`, relevant Playwright run), and screenshots/GIFs for UI changes.
- Mention required env or migration changes explicitly (for example in `supabase/migrations`).

## Implementation Review Workflow

For feature checkpoints, high-risk changes, pre-deployment review, or an explicit independent-review request, use `.codex/skills/implementation-review-workflow/SKILL.md` and `docs/AI_AGENT_IMPLEMENTATION_REVIEW_WORKFLOW.md`.

- Codex owns implementation, internal review, testing, checkpoint commits, and validated remediation.
- Claude Code owns read-only independent review and focused revalidation through `.claude/agents/independent-reviewer.md`.
- In the same worktree, never let Codex and Claude edit concurrently.
- Give Claude only the SPEC, completion criteria, checkpoint diff, run commands, and required test-data notes.
- Do not fix a Claude finding until Codex reproduces it and confirms evidence.
- Use Orca orchestration Runs and sequential Tasks when review provenance or supervised completion matters.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
