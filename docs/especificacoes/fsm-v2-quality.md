# Oliveira FSM V2 — quality and test automation

How the V2 is tested, stage by stage, and how the project doubles as Playwright and TypeScript practice.
**Proposal approved on 2026-12-18; nothing here is built.** The pilot settles the details and turns them into
`docs/qa/test-architecture.md`. Roadmap: [fsm-v2.md](fsm-v2.md). What runs today:
[testing-status.md](../qa/testing-status.md).

## Starting point

| Item | State | Decision |
|---|---|---|
| `tests/unit` (Vitest), with the FSM rules | Healthy | Keep apart |
| `tests/isolation` (Vitest, own database, recreated on each run) | Healthy | Keep; the model for the test database |
| `tests/api`, `tests/e2e` (Playwright) | Only sign-in is active; the rest is disabled and written for the old ERP screens | Reorganize |
| `person`, `people` and `dashboard` specs | The screens and the API changed | Replace with FSM tests, then delete |
| `a11y.spec.ts` (axe) | Part of it audits the login page by mistake | Reuse with a real session |
| CI | Four test jobs; API and E2E already run on every pull request | Evolve |
| `qa-reviewer` agent | Reviews tests, writes nothing | Keep and update |

Three problems the pilot fixes first:

1. Locally, both Playwright configurations reuse a running server, so tests would **write to the database
   used by hand**.
2. The API configuration uses port 3000, which is the web's.
3. Sign-in accepts five attempts a minute. Without reusing sessions, the suite fails by itself.

## Levels

| Level | Tool | Answers | Leaves out |
|---|---|---|---|
| Unit | Vitest | Is the rule right? Calculation, recurrence, transition | Database, HTTP, screen |
| Isolation | Vitest + real PostgreSQL | Does the database keep companies apart? | HTTP |
| API | Playwright `APIRequestContext` | Does the endpoint validate, authorize, store and answer correctly? | Every case of a rule already covered by unit tests |
| E2E | Playwright, browser | Does the user finish the flow? | Every field and message |

**A behaviour is tested at the lowest level that proves it.** API tests stay in Playwright: the same tool,
fixtures, report and language, with no second HTTP library.

Where to spend effort comes from risk: how likely it breaks and how much it hurts. In the FSM: completing a
work order, who sees what, generating work orders, totals of a quote, and immutable PMOC versions.

## Structure

```text
playwright.config.ts          # one file, with projects: setup, api, e2e
tests/
├── unit/                     # Vitest, as today
├── isolation/                # Vitest, as today
├── api/fsm/                  # customers.spec.ts, work-orders.spec.ts…
├── e2e/                      # auth/, customers/, equipment/, work-orders/…
└── support/                  # shared by api and e2e
    ├── fixtures/             # test.ts: session per profile, pages, API client
    ├── pages/                # one class per screen
    ├── components/           # table, toast, confirmation dialog
    ├── api/                  # client typed with @oliveira/schemas
    ├── data/                 # data builders
    └── environment/          # database, seed, test sign-ins
```

A folder is created when the first test needs it.

## Decisions

### Compared with the Cypress project used as a reference

| Practice there | Here | Why |
|---|---|---|
| Specs per module | **Keep** | Easy to find and to run by area |
| Page Object classes | **Keep, small** | Locators and actions of a screen. The main check stays in the test, where it is read |
| Reusable components | **Keep** for the table, toast and dialog | The FSM screens share them |
| Typed data files | **Adapt** to functions: `buildCustomer({ … })` | The test shows only what matters and names are unique |
| Shared actions layer with logs | **Leave out** | Playwright already waits, records and shows each action in the trace |
| Own logs | **Replace** with `test.step`, trace and HTML report | Less code, more evidence |
| Page Objects created in each test | **Replace** with fixtures | Setup and cleanup in one place, only when used |

### Rules

- **Classes** for screens and components; **functions** for data and calculation. No base class to inherit
  from.
- **A flow method** ("complete the work order") exists when a second test needs it. Generic methods such as
  `clickButton(name)` do not exist.
- **Locators:** `getByRole` and `getByLabel` first; `data-testid` ([testids.md](../qa/testids.md)) when the
  role is not unique. No CSS, XPath or `waitForTimeout`.
- **Assertions** that wait: `await expect(locator).toBeVisible()`.
- **Language:** tests run in English. One small test covers the switch to Portuguese.
- **Arrange through the API, check on the screen.** A work order test creates its customer and equipment by
  API.
- **Independence:** each test creates its data with unique names and relies on no order or total count.
- **Sign-in:** once per profile — administrator, manager, technician, user of another company — reused
  through `storageState`, in a git-ignored folder.
- **Small repetition is fine.** An abstraction needs two real uses.

### Relation to ISTQB

CTAL-TAE v2.0 separates test scripts, business logic and core libraries. Here they are the specs,
`tests/support` and Playwright. The syllabus advises scripts not to call the core library directly; here
`expect` stays in the test **on purpose**, to keep it readable. From CTFL v4.0.1 we use risk, equivalence
partitioning, boundary values, decision tables and state transitions, where they help.

| Technique | Where it fits in the FSM |
|---|---|
| State transition | Work order, quote and PMOC statuses |
| Decision table | What blocks completion; contract coverage |
| Boundary value | Expected range of a measurement; validity; end of month |
| Equivalence partitioning | Technical fields; files accepted |

## Rules, skills, agents and MCP

| Resource | For | Enters the context |
|---|---|---|
| Rule | A standard that always applies | At the start, or with `paths`, only when matching files are touched |
| Skill | A procedure, on demand | Its description at the start; the content when used |
| Agent | An analysis that would fill the conversation | Only when called, in its own context |
| MCP | An external tool, such as a browser | Names at the start; details when used |
| Hook | A guarantee | Runs by itself. A rule guides, a hook prevents |

Nothing here runs by itself or decides on quality without the product owner.

### One rule

`.claude/rules/testing.md`, for `tests/**` and `playwright.config.ts` only. Short, pointing to
`docs/qa/test-architecture.md` instead of repeating it. The sentence in `rules-global.md` that forbids
writing tests unless asked is updated with the pilot.

### Five skills

| Skill | Does | Created in |
|---|---|---|
| `qa-test-plan` | Reads a change and its rules; lists impact, risks, manual scenarios and gaps | Stage 0 |
| `qa-write-api` | Creates or extends API tests | Stage 1 |
| `qa-write-e2e` | Maps the screen; creates or extends E2E tests | Stage 1 |
| `qa-diagnose-failure` | Finds the cause of a failed API or E2E test: product, test, data or environment | Stage 2 |
| `qa-coverage-map` | Lists what is covered, missing and repeated | Stage 3 |

Creating and extending follow the same steps, so they share a skill. The writing skills **stop for approval**
after listing the scenarios. The diagnosis skill never weakens an assertion to make a test pass.

### Agents, read-only

| Agent | Role | When |
|---|---|---|
| `qa-reviewer` (exists) | Quality of the test code | Updated in stage 0 |
| `qa-lead` | Senior view: risk, strategy, audit of plans and coverage | Stage 1 |
| `test-failure-investigator` | Reads long traces and logs and returns the likely cause | Stage 2, if needed |

### Playwright MCP

Official, from Microsoft (Apache-2.0), and already configured on the owner's machine. It reads the screen
through the accessibility tree, which helps to choose `getByRole` and reveals accessibility failures.

- **For:** exploring screens and investigating. It does not replace the suite.
- **Care:** its own documentation says it is **not a security boundary**. Use it on `localhost`, with test
  accounts, an isolated profile and a fixed version instead of `@latest`.
- **Alternative:** Microsoft suggests the command line with skills for coding agents, because it uses less
  context. The pilot compares both and keeps one.

### Third-party skills

| Item | Origin | Decision |
|---|---|---|
| `playwright-cli` (in the repository; the command is not installed) | Official, Microsoft | Keep. It allows any `npx` and `npm` command without asking: restrict that. [skills.sh](https://skills.sh/microsoft/playwright-cli/playwright-cli) showed one of three audits failing (Snyk); the reason was not seen |
| `playwright-best-practices` (in the repository) | Third party, Currents (MIT) | Keep for reference. The project's rule wins |
| `vitest` (in the repository) | Third party, antfu | Keep |
| Playwright Test Agents: planner, generator, healer | Official | Not now. The healer changes tests by itself and may skip failing ones, against the learning goal. Look again after stage 4 |

No official skill specific to API testing was found. Nothing new is installed without checking origin,
documentation, permissions and security.

## Environment and data

| Subject | Proposal |
|---|---|
| Database | `oliveira_e2e_test`, recreated on each run, with the isolation suite's guard: it refuses a name not ending in `_test` |
| Servers | Own ports, never reusing the development ones. The pilot decides whether the web must run built. `dev:doctor` learns to recognize them |
| Files | Own temporary folder |
| Base data | Two companies, profiles and a minimal catalog. Each test creates the rest |
| Credentials | Environment variables with local-only values |
| Evidence | Trace on the first retry in CI and on failure locally; screenshot on failure; video off. The API's `x-trace-id` attached to the report |
| Retries | 0 locally, 1 in CI. A test that passes only on the second try is a defect |

## CI

| Moment | What runs |
|---|---|
| Local | Unit tests and the tests of the changed module |
| Pull request | Build, unit, isolation, and API and E2E tagged `@critical`. **Blocks** |
| Scheduled regression, from stage 3 | Everything. Does **not** block at first |
| Failure | HTML report and traces kept for a few days |

A test earns `@critical` after proving stable. An unstable one leaves the blocking group with an issue open,
never forgotten. It all uses the existing GitHub Actions.

## Pilot

Part of stage 0. Small on purpose.

1. Update Playwright (1.61 to 1.66 when checked) and merge the configurations.
2. Separate database, ports and data.
3. **API:** create, read and validate a customer; a technician without permission; another company sees
   nothing.
4. **E2E:** sign in and create a customer.
5. `testing.md`, `docs/qa/test-architecture.md`, an ADR and the `qa-test-plan` skill.
6. **Stop for the product owner's review before expanding.**

**Acceptance**

- Ten runs in a row without a failure.
- No new record in the development database.
- The product owner runs, debugs and changes a test following only the guide.

## Learning

- Each delivery explains its decisions and the Playwright feature it uses.
- **One example is given, the variation is the owner's:** one to three scenarios are described for them to
  write, and reviewed without being rewritten.

| Stages | The owner practises |
|---|---|
| 0 and 1 | Changing data and assertions |
| 2 and 3 | Writing specs |
| 4 and 5 | Writing Page Objects and fixtures |
| 6 to 8 | Leading the automation, with review |

The guide covers running, debugging (UI mode and trace), conventions, and how each Cypress habit translates.

## Sources

- **Playwright:** [best practices](https://playwright.dev/docs/best-practices),
  [Page Objects](https://playwright.dev/docs/pom), [fixtures](https://playwright.dev/docs/test-fixtures),
  [API testing](https://playwright.dev/docs/api-testing), [authentication](https://playwright.dev/docs/auth),
  [retries](https://playwright.dev/docs/test-retries), [tags](https://playwright.dev/docs/test-annotations),
  [CI](https://playwright.dev/docs/ci), [Test Agents](https://playwright.dev/docs/test-agents),
  [MCP](https://github.com/microsoft/playwright-mcp), [CLI](https://github.com/microsoft/playwright-cli)
- **Claude Code:** [rules](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills),
  [subagents](https://code.claude.com/docs/en/sub-agents), [MCP](https://code.claude.com/docs/en/mcp),
  [features overview](https://code.claude.com/docs/en/features-overview)
- **ISTQB:** [CTFL v4.0.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf),
  [CTAL-TAE v2.0](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTAL-TAE_Syllabus_v2.0.pdf), read in
  part
