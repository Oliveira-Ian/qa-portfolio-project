# Oliveira FSM V2 — roadmap

**Status:** roadmap approved by the product owner on 2026-12-18. Nothing is built yet. Each feature gets
its own short specification before code. The V1 is [fsm-v1.md](fsm-v1.md).

| Document | What it answers |
|---|---|
| This one | What is built, in which order, and how each stage is accepted |
| [fsm-v2-diagnosis.md](fsm-v2-diagnosis.md) | What exists today, what must be fixed first, whether the architecture holds |
| [fsm-v2-benchmark.md](fsm-v2-benchmark.md) | What Auvo and Field Control offer, with the evidence for each claim |
| [fsm-v2-records-and-contracts.md](fsm-v2-records-and-contracts.md) | Customers, equipment, QR codes, multi-equipment work orders, contracts, plans, quotes |
| [fsm-v2-pmoc.md](fsm-v2-pmoc.md) | PMOC: regulation, templates, versions, responsibilities, legal limits |
| [fsm-v2-quality.md](fsm-v2-quality.md) | Test architecture, rules, skills, agents, MCP, CI and the learning path |

## Constraints

- **Local only.** The product is a portfolio project, run on the owner's machine. No hosting, no paid
  service, no external server. Publishing is not decided; what depends on it is under
  [Future](#future-outside-the-v2).
- **The V1 is preserved**, the Design System V2 above all: the same list (`EntityList`), record and form
  (`RecordEditor`) patterns, record tabs, one Save, a red border plus a toast on errors, English and
  Portuguese. A new screen goes through the design canvas before code.
- **Not an ERP.** Contracts and quotes carry prices for reference; nothing issues invoices, charges or
  pays.
- **Test automation is part of every stage**, not a phase at the end.

## What the V2 solves

The V1's base is sound: company isolation, permissions, work order history, checklists, photos,
signature and the PDF report. Three links are missing:

1. **The customer's structure** — no environments, documents or technical data per equipment category.
2. **A work order for several equipment** — today it holds one, which rules out PMOC and large contracts.
3. **Recurrence** — the next preventive date is calculated, but nobody opens the work order.

## Stages

Effort is relative: M or L. Every stage is a milestone made of small features, one branch and one pull
request each.

| # | Stage | Depends on | Effort |
|---|---|---|---|
| 0 | [Preparation and QA pilot](#stage-0--preparation-and-qa-pilot) | — | M |
| 1 | [Stronger records](#stage-1--stronger-records) | 0 | L |
| 2 | [Work orders with several equipment](#stage-2--work-orders-with-several-equipment) | 0 | L |
| 3 | [Service contracts](#stage-3--service-contracts) | 1 | L |
| 4 | [Maintenance plans and work order generation](#stage-4--maintenance-plans-and-work-order-generation) | 2, 3 | L |
| 5 | [PMOC](#stage-5--pmoc) | 1, 2, 4 | L |
| 6 | [Schedule and teams](#stage-6--schedule-and-teams) | 4 | L |
| 7 | [Requests, SLA and indicators](#stage-7--requests-sla-and-indicators) | 3, 4, 6 | M |
| 8 | [Quotes and stock](#stage-8--quotes-and-stock) | 2 (quotes), 7 (stock) | L |

- **Flexible:** quotes need only stage 2 and may be brought forward.
- **Review point:** the end of stage 4. The order of what remains is confirmed there.

### A stage is done when

1. its acceptance criteria were checked one by one;
2. the new rules have unit tests, and the API and E2E tests listed for it exist;
3. the product owner ran the manual test plan;
4. the critical regression is green.

### Stage 0 — Preparation and QA pilot

| | |
|---|---|
| **Objective** | Fix problems P1 to P4 of the [diagnosis](fsm-v2-diagnosis.md#problems-to-fix-before-the-v2) and lay the base of the automation |
| **Features** | 1. QA pilot ([scope](fsm-v2-quality.md#pilot)). 2. Lock the work order during a change. 3. Refuse a change of customer on equipment that has work orders. 4. Pagination in the record tabs. 5. Photo thumbnails |
| **Benefit** | Reliable data, and a safety net for everything that follows |
| **Dependencies** | None |
| **Risks** | Low; touches the status flow |
| **Impact on today's structure** | No new table |
| **Tests** | API: customers, concurrent status changes. E2E: sign-in, creating a customer |

**Acceptance**

- Two simultaneous status changes on one work order: one is accepted, the other refused.
- A customer with 300 equipment reaches all of them from its record.
- A work order with 60 photos opens and produces its PDF with the production rate limit on.
- The pilot meets [its own criteria](fsm-v2-quality.md#pilot).

### Stage 1 — Stronger records

| | |
|---|---|
| **Objective** | A complete customer and equipment record, for any line of business |
| **Features** | 1. Documents on customers and equipment, and the customer's photo. 2. Equipment categories with technical fields. 3. Environments per address. 4. QR code and labels |
| **Benefit** | Useful at once, and the base of contracts and PMOC |
| **Dependencies** | Stage 0 |
| **Risks** | Free-text categories duplicated on conversion; malicious files |
| **Impact on today's structure** | New tables for attachments, categories, fields and environments. `Equipment.category` (text) becomes a reference; `Equipment.location` stays |
| **Tests** | Unit: technical field validation. API: upload, permission, another company. E2E: creating a customer and its equipment |

**Acceptance**

- An air conditioner and a CCTV camera are registered with their own fields, with no new column.
- A user without the permission cannot open a document, not even by its address.
- No existing category is lost in the conversion.
- The code printed on a label finds its equipment.

### Stage 2 — Work orders with several equipment

| | |
|---|---|
| **Objective** | One visit, one work order, several equipment |
| **Features** | 1. **Before any change**, API and E2E tests of today's flow. 2. Equipment list on the work order. 3. Checklist, photos, measurements and materials per equipment. 4. Result of each: done, or not done with a reason. 5. PDF grouped by equipment. 6. Lighter API answers (P5) |
| **Benefit** | Makes contracts and PMOC possible |
| **Dependencies** | Stage 0 |
| **Risks** | **The highest of the V2**: it changes the centre of the product. Mitigated by testing the current flow first, migrating what exists and keeping the screen as it is when there is one equipment |
| **Impact on today's structure** | New join table; `WorkOrder.equipmentId` is migrated and dropped in the same stage |
| **Tests** | Unit: what blocks completion. API: execution and the technician's permissions. E2E: create, execute and complete |

**Acceptance**

- Work orders created before the change open and print the same content.
- A work order with 40 equipment and 20 checklist items each can be executed without noticeable delay.
- Only the equipment marked as done has its preventive date renewed.

### Stage 3 — Service contracts

| | |
|---|---|
| **Objective** | Know what each customer contracted |
| **Features** | 1. Contract: term, status, documents, informative monthly value and index. 2. Coverage: addresses or equipment, and services included or excluded. 3. Response and resolution times that suggest the due date. 4. The contract on the work order, an "outside the contract" warning, expiry alert and renewal with history |
| **Benefit** | Connects what was sold to what is executed |
| **Dependencies** | Stage 1 |
| **Risks** | Drifting into finance; coverage rules that are too complex. The system warns and never blocks |
| **Impact on today's structure** | New tables; an optional contract on the work order |
| **Tests** | Unit: coverage, term and due date. API: values hidden without permission. E2E: create a contract and open a covered work order |

**Acceptance**

- A hospital with three addresses and two contracts shows the right contract on each work order.
- Values reach only users with the permission — in the API answer, not just on the screen.
- A renewal keeps the previous term and its conditions visible.

### Stage 4 — Maintenance plans and work order generation

| | |
|---|---|
| **Objective** | Preventive work orders open by themselves |
| **Features** | 1. Plan with routines and equipment. 2. Forecast of visits, with skip and reschedule. 3. Generation ahead of time, automatic and by a button. 4. Late visits and plan compliance |
| **Benefit** | Closes the largest gap in daily use |
| **Dependencies** | Stages 2 and 3 (the contract is optional on a plan) |
| **Risks** | Duplicated work orders; a process with no signed-in user, which still needs a company context because of row-level security |
| **Impact on today's structure** | The first scheduled process, **inside the local API**, with no external service (needs an ADR). `maintenanceIntervalDays` then applies only to equipment without a plan |
| **Tests** | Unit: recurrence, end of month, leap year. API: repeated generation. E2E: from the plan to a completed work order |

**Acceptance**

- Generating twice creates nothing twice, also when two runs overlap.
- A monthly and a quarterly routine due on the same date share one work order.
- A company never generates or sees another company's work orders.
- If the API was off on the due date, the visit is generated at the next start.

### Stage 5 — PMOC

| | |
|---|---|
| **Objective** | A complete, traceable PMOC on top of the stage 4 engine ([specification](fsm-v2-pmoc.md)) |
| **Features** | 1. Responsible people, ART/TRT and environment data. 2. Starting templates. 3. Review, approval and versions. 4. Frozen PDF and execution report. 5. Air quality reports as documents |
| **Benefit** | The main differentiator for air conditioning companies |
| **Dependencies** | Stages 1, 2 and 4 |
| **Risks** | Regulation, and an undue promise of compliance |
| **Impact on today's structure** | PDFs start being produced by the API, which a future app also needs |
| **Tests** | Unit: transitions and required data. API: immutable version, permissions. E2E: from the template to the issued PDF |

**Acceptance**

- The document covers the six sections of Annex I of Portaria 3.523/1998.
- No screen or PDF states that the customer is compliant.
- An issued version does not change when the records behind it change.
- It cannot be approved without a frequency for every activity and an identified technical responsible.
- A plan that is not a PMOC shows no PMOC field.

### Stage 6 — Schedule and teams

| | |
|---|---|
| **Objective** | Plan the week visually |
| **Features** | 1. Day, week and month calendar. 2. Schedule per technician, dragging to assign and reschedule. 3. Overlap and unavailability. 4. Skills with an expiry date and a warning when assigning. 5. Duplicate and reopen a work order |
| **Benefit** | Absorbs the volume the plans create |
| **Dependencies** | Stage 4 |
| **Risks** | Performance and accessibility of dragging. `@dnd-kit` is already in the project |
| **Impact on today's structure** | Small. More than one technician per work order is [an open decision](#open-decisions) |
| **Tests** | Unit: overlap and expiry. API: reassign and reopen. E2E: reschedule on the calendar |

**Acceptance**

- Rescheduling on the calendar leaves the same history as on the form.
- Everything done by dragging can be done without it.
- Ten technicians and 100 work orders in a week remain fluid.

### Stage 7 — Requests, SLA and indicators

| | |
|---|---|
| **Objective** | Measure the service |
| **Features** | 1. Request registered by the team, with a triage that turns it into a work order. 2. SLA compliance. 3. Reports by period, customer, technician and equipment, with export. 4. Cost on the catalog and per equipment. 5. Notices inside the system |
| **Benefit** | Decisions based on data |
| **Dependencies** | Stages 3, 4 and 6 |
| **Risks** | An indicator nobody agrees on: its formula is shown on the screen |
| **Impact on today's structure** | Tables for requests and notices; indexes for queries by period |
| **Tests** | Unit: formulas. API: totals over known data. E2E: from the request to the work order |

**Acceptance**

- Every number opens the list that produced it.
- Cost reaches only users with the permission.

### Stage 8 — Quotes and stock

| | |
|---|---|
| **Objective** | Complete the commercial cycle without becoming an ERP |
| **Features** | 1. Quote with items, discounts, conditions and validity. 2. Revisions, recorded answer and PDF. 3. Conversion into a work order. 4. Stock per branch and technician, reduced by the work order, with a minimum alert |
| **Benefit** | Shows the service from the quote to its execution |
| **Dependencies** | Stage 2 for quotes; stage 7 (cost) for stock |
| **Risks** | Tax scope, which stays out; rounding errors |
| **Impact on today's structure** | New tables on top of today's catalog |
| **Tests** | Unit: calculation and rounding. API: transitions and permissions. E2E: create, revise, approve and convert |

**Acceptance**

- Totals are the same on the screen, in the API and in the PDF.
- An approved quote becomes a work order with nothing typed again.
- The balance always equals the sum of its movements.

## Risks

| Risk | Mitigation |
|---|---|
| Regression in the work order (stage 2) | Tests of the current flow before the change |
| Automation becoming a project of its own | Critical flows only; folders and skills are created when first used |
| The size of the scope | Small features, and a review at the end of stage 4 |
| PMOC misread as a guarantee | Neutral wording, versions, and professional validation before real use |
| Unknown behaviour with many records | Measured with a large data set before stage 4 |

## Open decisions

Answered in the specification of the stage, not before.

| Stage | Question |
|---|---|
| 4 | Fixed calendar, or counted from the last service done? How many days ahead are work orders opened? Does a visit on a weekend move? |
| 6 | More than one technician per work order? Who may reopen, and does the customer sign again? |
| 8 | Discount per item, on the total, or both? |

## Future, outside the V2

Recorded so the V2 does not block them. None is planned.

| Item | Why it is out |
|---|---|
| Hosting, cloud storage, production infrastructure | Publishing is not decided |
| Customer portal, public links to reports, external reviews, digital approval of quotes | Need access from outside |
| E-mail sending and password recovery | Depend on publishing |
| Billing, invoices, payables and receivables | Would turn the product into an ERP |
| GPS, routes, mileage, vehicles, expenses | Depend on a phone app |
| Maintenance by hour meter, usage or condition | Plans start with the calendar; another trigger can be added to the same plan |
| Equipment inside equipment; free-form forms and statuses | Complexity without a present need |
| AI, sensors, WhatsApp, microservices | No proven need |
| Phone app | After the V2; what it needs from the API is in the [diagnosis](fsm-v2-diagnosis.md#getting-ready-for-a-phone-app) |
