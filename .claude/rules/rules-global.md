# Use a Modular File Structure:

Use the /app directory for routing (App Router) with Next.js 16 or version provided.
Keep business logic separate from UI components.
Organize `apps/web` with clear directories: `components/` (shared UI, e.g. `components/ui`,
`components/data-table`), `lib/` (data-access clients, session, formatting, navigation), and
Tailwind CSS for styling (no separate `/styles` directory). There is no top-level `/hooks` or
`/services` directory — feature-specific hooks live next to the feature that uses them (e.g.
`components/people/use-person-form.ts`), and API calls live in `lib/api/`.

# Data Access Layer (DAL) and Services:

Avoid mixing data fetching logic directly in components.

This project's ORM is **Prisma** — always Prisma, never Drizzle or any other ORM/query builder.
`apps/api`'s repositories are the only layer that imports `@prisma/client`
(see `apps/api/src/config/prisma.ts`); nothing above them knows Prisma is underneath.

# Directory Structure for DAL:

Use a consistent folder structure for data access and actions within each page module — file names
are semantic and descriptive (e.g. `person-list.tsx`, `create-profile-form.tsx`,
`get-grid-preferences.ts`), never a generic name like `content.tsx`:

- app/
  - erp/
    - records/people/people/
      - `_components/` # UI for the routine — e.g. `person-list.tsx`, `person-columns.tsx`
      - `_data-access/` # Data Access Layer (DAL) for the routine
      - `_actions/` # Server Actions for the routine

Always use the underscore-prefixed form (`_components`, `_data-access`, `_actions`) — Next.js treats
a leading `_` as a private folder that never becomes a route. This is the one convention used
throughout the codebase; a folder without the underscore is not a variant, it's a typo.

Full file tree, per-file responsibilities, and a worked example: `docs/templates/new-routine.md`
(People — `apps/web/app/erp/records/people/people/` — is the reference implementation).
The Server Component / Client Component / Server Action / Data Access layering itself — what each
layer is responsible for, and the request-to-response flow through them — lives in
`.claude/rules/nextjs-page-pattern.md`, which only loads while working under `apps/web/app/**` or
`apps/web/components/**`.

**Platform access model (ADR 0018/0019):** `Company`, `Membership`, `CompanyProduct` and
`ProductAccess` (`docs/especificacoes/platform-access-model.md`) — the Oliveira ERP is an existing
product served under `/erp`, and no role bypasses a permission check.

**Tenant isolation (ADR 0012, #60) is in place:** every business table has a NOT NULL `companyId`,
a forced row-level security policy, and is listed in `TENANT_MODELS`
(`apps/api/src/config/tenant-scope.ts`). The API connects as a role RLS applies to; the company
comes only from the request context (`requireAuth`), never from the client. A new company-scoped
table therefore needs, in its own migration, the `company_isolation` policy (ENABLE + FORCE), a
`@@unique([companyId, id])` for composite foreign keys, company-first indexes, and an entry in
`TENANT_MODELS` — `npm run test:isolation` fails otherwise. A unit of work goes through
`withTransaction()` from `config/prisma.ts`, never `prisma.$transaction` (an ESLint rule enforces
it). `AccessAccount` is the identity (it has its own `name`); a member's `Person` is linked per
company from `Membership.personId` (ADR 0013 addendum).

# Language Standard — English for Everything Technical

Decided 2026-07-30, after the app's navigation catalog (sidebar/breadcrumb/search)
and its URLs turned out to be entirely in Portuguese while the rest of the app
(forms, tables, toasts, home page, and every code identifier) was already English —
an inconsistency that had never been written down as a rule.

**English is the only language for anything technical**, no exceptions: folder and
file names, route/URL slugs, components, hooks, services, types, interfaces,
constants, variables, function names, database column/model names, and seeded data
values (e.g. profile names). This was already true almost everywhere in the codebase
before this rule existed — this section makes it explicit and permanent so it never
drifts back.

**Display text shown to the user lives in the message catalogues** (`apps/web/lib/i18n/`, the
i18n phase this section used to announce — `docs/design/i18n.md`): English is the default and the
fallback, `pt-BR` the second language, and a language switch exists on the auth screens and in the
account menu. Portuguese strings belong in `pt-BR.ts` and its sibling catalogue files and **nowhere
else** — not as a literal in a component, and not as a "just this one label" exception: the last time
that happened (the navigation catalog), it silently became the only Portuguese surface in an
otherwise all-English app. A new user-facing string is a catalogue key, in English and in
Portuguese, used through `useT()` / `getTranslator()`. Product names are proper nouns and are never
translated.

Portuguese business/domain vocabulary may still appear as prose in comments or docs
when it's genuinely clearer that way (e.g. explaining a Brazil-specific document
rule), but never as an identifier, file/folder name, route segment, or user-facing
string.

**The one exception is conversation itself** — talk with the user in whatever language
they use with Claude (Portuguese, in practice). This rule is only about what ends up
in the codebase.

# Form - Required form template.

- All forms must use inputs following ShadcnUI with React hook form and data validation with ZOD.
- Required reference: https://ui.shadcn.com/docs/forms/react-hook-form

# Testing Strategy:

This project uses **Vitest** (`tests/unit/`, pure logic; `tests/isolation/`, tenant isolation
against a real database — the approved exception, ADR 0012) and **Playwright** (`tests/api/`,
`tests/e2e/`) — not Jest or React Testing Library. See `docs/qa/testing-status.md` for what's
currently active versus temporarily disabled, and do not write or repair automated tests unless
explicitly asked to — the full testing strategy is a deliberate, separate phase of this project.

# Local Development Servers — Ports & Workflow

Fixed pairing, matches `docs/index.md`'s Quick Start and `apps/web/lib/api/client.ts`'s default
`API_URL`:

- `apps/web` → **http://localhost:3000**
- `apps/api` → **http://localhost:3001**

To bring both up from the repo root:

```bash
PORT=3001 npm run dev -w apps/api    # http://localhost:3001
npm run dev -w apps/web              # http://localhost:3000
```

Before starting, check nothing stale already holds these ports — a leftover process from an earlier
session silently serves outdated code (it won't reflect changes made since it started, and won't
necessarily fail obviously; a stale server can still answer `/health` and render pages, just with old
behavior) — and duplicate/orphaned dev-server processes competing for CPU and memory are the single
most common cause of the whole system feeling slow, independent of anything in the code:

```bash
npm run dev:doctor
```

Runs `scripts/dev-doctor.ps1` — answers "is there exactly one web, one API and one database?" and ends
with a summary that says what to fix. It reports which PID actually owns ports 3000/3001, its memory,
the running Docker containers and the machine's free memory, and flags (a) high memory on a listener
(web above 2.5GB, API above 300MB), (b) as `DUPLICATE` a second server of this project on another port
(`next dev` moves to 3002 by itself when 3000 is taken), (c) a second Postgres, another project's
container holding port 5432, or the compose `api`/`web` running beside the dev servers — containers are
only reported, never stopped — and (d) as `ORPHAN` any other node.exe
process of a dev server — the npm wrapper (`npm-cli.js run dev -w apps/(web|api)`), the tsx watcher,
the API server, `next dev` — that isn't part of either listening process's tree (walked through
`cmd.exe` too, the way npm starts it on Windows), i.e. an orphaned duplicate from a server that was
never cleanly stopped. Read-only by default; `npm run dev:doctor -- -StopOrphans` stops exactly what
it flagged as orphaned or duplicate, never a listener's tree nor another project's server. Orphans of this shape once left Windows unable to
start Turbopack's PostCSS worker (`0xc0000142`, every page a 500).

**Run `npm run dev:doctor` after every code change to this project (not just proposing one), before
telling the user the system is ready to test.** Interpret what it reports and clean up anything it
flags (`taskkill //F //PID <pid>`, or every flagged orphan at once with `npm run dev:doctor -- -StopOrphans`) before restarting — don't restart blindly without looking first,
and don't leave a flagged duplicate/high-memory process running just because the ports already
respond. Then bring `apps/web` and `apps/api` back up and leave them running at
`http://localhost:3000`/`:3001` so the user can immediately test in a browser — don't stop them at
the end of a task unless asked to. If they were already running before the change, restart both
rather than trust hot-reload: Next's dev server usually picks up file changes on its own, but a
change to `next.config.ts`, an env file, or anything in `apps/api` (no hot-reload there) needs a real
restart to actually be served — and `npm run dev:doctor` is exactly how to confirm the restart
actually took (new PID, normal memory) rather than assuming it did.

A `next dev` (Turbopack) process for `apps/web` running several hundred MB to ~1GB at idle, even
seconds after a fresh start, is this project's normal baseline in this environment — not a leak from
a code change. It climbs with every page it compiles; `dev:doctor` asks for a restart only when it passes 2.5GB.

# Security and Authentication

This project does **not** use Supabase. Auth is a self-hosted JWT session (`jose`, `apps/api/src/modules/auth/token.ts`)
issued by `POST /api/auth/login`, passwords hashed with bcrypt (`apps/api/src/modules/auth/password.ts`),
and the token is stored in an **httpOnly** cookie by a Server Action — never read by client
JavaScript, never sent from the browser to the API directly. See `docs/product/access_control.md`
for the full role/permission model.

# Specific Naming Patterns

- Prefix event handlers with 'handle': handleClick, handleSubmit
- Prefix boolean variables with verbs: isLoading, hasError, canSubmit
- Prefix custom hooks with 'use': useAuth, useForm
- Use complete words over abbreviations except for:
- err (error)
- req (request)
- res (response)
- props (properties)
- ref (reference)

# Git Workflow & Releases

Full detail: `docs/process/development-workflow.md` and `docs/process/versioning.md`. What applies
every time you touch git:

- **Branches** follow `<type>/<issue-number>-<slug>`, cut from `develop` (a `hotfix/…` is cut from
  `main`). When the work has no GitHub issue yet, use `0` as the issue number — e.g.
  `chore/0-session-start-git-context` — instead of inventing another placeholder. File the issue
  retroactively and rename the branch once one exists. Never commit directly to `main` or `develop`.
- **Commits** are Conventional Commits in English, atomic. The type decides the release: `fix` is a
  patch, `feat` a minor, `!` after the type a major (in the title: squash commits keep no body, so a
  `BREAKING CHANGE:` footer would be lost); `docs`,
  `refactor`, `test`, `ci`, `chore`, `style` and `build` release nothing on their own. Pick the type
  for the effect on whoever runs the product.
- **Pull requests** target `develop`, and the title is a Conventional Commit too — it becomes the
  squash commit that release-please reads. Squash work PRs. `develop` → `main` and the post-release
  `main` → `develop` sync use a **merge commit**, never squash. Open a `develop` → `main` PR only
  when the user asks for a release.
- **Never create tags or GitHub Releases, and never edit `CHANGELOG.md`, the root `package.json`
  version, or `.release-please-manifest.json`.** release-please does all of that from the release PR.
  A critical bug in the published version gets a `fix:` PR from a `hotfix/…` branch into `main`.
- **Docker images** are published only by `.github/workflows/release.yml`, only when a Release is
  created. Do not add a step that pushes images anywhere else.
