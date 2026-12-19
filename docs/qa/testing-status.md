# Testing Status

What's active, what's disabled, and why — so a red run or a skipped spec never has to be
re-diagnosed from scratch. This is a status snapshot, not a test plan; it should shrink as specs get
fixed and disappear once the full testing-strategy phase lands (see "What the future phase needs to
build" below).

## Active

- `tests/unit/**/*.test.ts` (Vitest, `npm run test:unit`) — pure logic, no auth/UI drift possible. Healthy.
- `tests/unit/fsm/` (Vitest, asked for by the product owner on 2026-12-18) — the regression suite of
  Oliveira FSM's rules: the status machine, every write schema, São Paulo's time zone, who sees and
  works on a work order, when it is overdue, the next preventive, formatting in both languages, record
  → form conversions, what a checklist answer accepts, what blocks completing a work order, which files
  are photos, and that refusals exist in Portuguese. `tests/unit/person-usage.test.ts`
  covers what the ERP and the FSM each do with a shared person. No browser, server or database: screens,
  routes and queries are **not** covered — that is the API/E2E phase below. A new FSM rule goes in a
  `*.rules.ts` module or `packages/schemas`, where this suite can reach it.
- `tests/api/auth.spec.ts` — the login half matches the current `/api/auth/*` contract (messages,
  status codes). The `POST /api/auth/register` describe is `fixme`: public sign-up is off by default
  (`PUBLIC_REGISTRATION_ENABLED`, decided 2026-11-10 — a company adds its own members), so the route
  answers 404.
- `tests/e2e/auth.spec.ts` — the login specs match the current UI. "register, log in and land on the
  home placeholder" is `fixme` for the same reason, as is the `register` page in `a11y.spec.ts`.
  With the flag on (a test environment that needs sign-up), they apply as written.
- `tests/isolation/*.test.ts` (Vitest, `npm run test:isolation`) — tenant isolation against a real
  PostgreSQL (docs/adr/0012's required tests, the approved exception to "no tests unless asked").
  `global-setup.ts` drops and recreates `oliveira_test` (it refuses any name not ending in `_test`),
  runs `npm run db:roles` and every migration, then the suite runs the API's own Prisma client and
  repositories as two companies. Its own CI job. Locally it needs the Compose Postgres on 5432.
- `tests/unit/observability.test.ts` (Vitest) — the `x-trace-id` header names the trace the request
  was recorded in, and the API's log lines carry no query string, client address or credential. No
  collector or database needed.

### Investigating a failed test with the trace

Every API response carries an `x-trace-id` header, and the API and the web app push their telemetry
to the optional local Grafana stack (`npm run obs:up`; `docs/operations/observability.md`). No spec
is changed for this. A red run is followed from the assertion to its evidence:

1. **API test:** the failing request's response headers hold the trace id (`curl -i` the same call,
   or read `response.headers()['x-trace-id']` in a scratch run). Paste it into Grafana > Explore >
   Tempo for the trace, and into Loki (`{service_name="oliveira-api"} | trace_id="…"`) for the lines.
2. **E2E test:** the browser only talks to the web app, whose responses have no trace id. Search
   Tempo for the route and the time of the failure instead
   (`{ resource.service.name = "oliveira-web" && name =~ "GET /records.*" }` in the run's time
   window); the trace shows the page, its `fetch` calls to the API and the queries behind them.
3. **Was it isolated?** The "Oliveira API - Overview" dashboard shows whether the same route also had
   errors or a latency spike around that moment.

### What the active specs need in CI

The specs are healthy, but two of them depend on setup that `.github/workflows/ci.yml` has to do
explicitly — a red run that mentions either is a missing CI step, not a broken spec:

- **A built `packages/schemas`** (`unit-tests`, `api-tests`, `e2e-tests`). `@oliveira/schemas`
  resolves to `dist/`, so `tests/unit/email.test.ts` fails to import it on a clean checkout.
- **A seeded database (no longer needed by `auth.spec.ts`).** It used to be: the spec registers a
  user and lands on `/home`, which called `GET /api/persons/summary` and needed `person:view` from the
  seeded `isDefault` profile. Since the Platform access model (`docs/adr/0018`) a self-registered user
  has no company, no ERP seat and no profile, so `/home` renders the Platform Home's "no company" state
  (`app/(platform)/home/page.tsx`, which carries `data-testid="home-page"` itself) rather than a
  dashboard; the seed is irrelevant to it.
  `tests/api` does not need the seed either: it only calls the public `/api/auth/*` routes.

## Disabled (`test.fixme` / `test.describe.fixme`)

The project went through an auth phase (session-gated routes, `requireAuth`), a data-model change
(`type` → `types[]`), and a navigation-catalog rebuild (nested routes, new testids, click-only-selects
grids) after these specs were written. Nobody went back to update them. Rather than rewrite or delete
them now, each is marked `fixme` in place with a comment explaining exactly what's stale — the
structure, configs and CI job stay, and Playwright reports them as `fixme`/skipped instead of failing
the build.

| File | Why it's stale |
|---|---|
| `tests/api/person.spec.ts` | No `Authorization` header — every request now gets `401` from `requireAuth`. Payload uses `type` (singular); the schema now requires `types: string[]`. |
| `tests/e2e/people.spec.ts` | No login — `/people/*` redirects to `/login` (`proxy.ts`). Uses `person-button-edit`/`person-button-delete`; the real testids are `person-list-button-edit`/`person-list-button-delete`. Uses row `dblclick` to open a record; `DataTable` only selects on click by design (View/Edit/Delete live in the row's action menu). |
| `tests/e2e/dashboard.spec.ts` | Its own top comment ("No auth guard exists yet") is false — `/home` requires a session. Uses `dashboard-nav-people`/`dashboard-nav-users`; the catalog now emits `dashboard-nav-module`/`dashboard-nav-group`. Asserts the sidebar can move fully off-screen (`boundingBox().x < 0`); the sidebar is always at least the compact icon rail by design and never fully hides. |
| `tests/e2e/a11y.spec.ts` | Three of its five pages (`home`, `people list`, `people form (new)`) require a session; without one they silently audit `/login` instead — a false positive, not a real accessibility gate. `login`/`register` are public and stay active. |

## What the future phase needs to build

That phase is now planned as part of the FSM V2, starting with a small pilot:
`docs/especificacoes/fsm-v2-quality.md`. The list below is the input it starts from.

This is deliberately **not** being built now — see `docs/index.md`/the project's evolution plan for
why. When it is:

1. **API auth fixture** — a `test.extend` in `tests/api/` that logs in as the seeded admin once and
   hands every test a `request` context with `Authorization` already attached.
2. **E2E auth fixture** — a `globalSetup` that logs in once and reuses a Playwright `storageState`,
   instead of each spec re-doing the login UI flow.
3. Rewrite `tests/api/person.spec.ts` against the current `types[]` payload, authenticated.
4. Rewrite `tests/e2e/people.spec.ts`/`dashboard.spec.ts` against current testids and the
   select-then-use-the-action-menu interaction model (no row `dblclick`, no `boundingBox` sign check).
5. Re-point `tests/e2e/a11y.spec.ts`'s `home`/`people list`/`people form (new)` cases through the E2E
   auth fixture so they audit the actual authenticated page.
6. A Playwright fixture that attaches the `x-trace-id` of every API response to the test report, so
   step 1 above needs no manual reproduction. Kept out of this phase on purpose: it changes how
   every spec gets its `request`.
7. Once `apps/api/src/utils/email.ts` no longer needs to exist as a back-compat re-export (see the
   evolution plan's backend cleanup phase), move `tests/unit/email.test.ts`'s import to
   `@oliveira/schemas` directly.
