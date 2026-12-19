# Oliveira FSM V2 — diagnosis of the current system

Read from the code on 2026-12-18 (commit `08dd86b`): schema, API, screens, permissions, tests and CI. The
screens were read, not walked through in a browser. Line numbers are from that commit. Roadmap:
[fsm-v2.md](fsm-v2.md).

## What exists

| Area | Verdict | Today | Missing |
|---|---|---|---|
| Customers | Evolve | Person, several addresses, contacts, service instructions, default branch, record with tabs | Photo, documents, contracts, environments |
| Equipment | Evolve | Manufacturer, model, serial number, tag, warranty, criticality, up to 12 photos, history, calculated next preventive | Technical fields per category (`category` is free text), documents, QR code, environment |
| Contracts | Missing | Nothing. The `ContractStatus` enum belongs to the company's product subscription (`CompanyProduct`) | Everything. The entity is named `ServiceContract` to avoid the clash |
| Work orders | Evolve | Six statuses, priority, due date, one technician, materials, notes, append-only history | Several equipment, reopen, duplicate |
| Checklist, photos, signature, PDF | Adequate | Six answer types, expected range, rules that block completion, up to 60 photos | Grouping by equipment; the company's logo on the PDF |
| Preventive maintenance | Partial | `maintenanceIntervalDays` and "counts as preventive" on the type | Plans and generation of work orders |
| Schedule | Partial | Today's list and load per technician on the dashboard | Calendar, overlap, dragging |
| SLA | Partial | Hours per work order type, overdue list | Per contract, response and resolution apart, compliance |
| Quotes and stock | Missing | Catalog with a price, copied to the work order item | Both modules; cost on the catalog |
| Permissions, branches, isolation | Adequate | Row-level security, profiles per product | New permissions with each module |
| Dashboard | Evolve | Counts, the week, what needs attention | Reports by period, customer, technician and equipment |

Other facts the V2 starts from:

- The PDF is produced by the web application (`@react-pdf/renderer`), not by the API.
- The API has no scheduled process.
- Files are JPEG and PNG only, in a local folder behind `apps/api/src/config/storage.ts`.
- Only the work order keeps a history (`WorkOrderEvent`).
- The local database has 20 equipment and 39 work orders.

## Problems to fix before the V2

| # | Problem | Severity | When |
|---|---|---|---|
| P1 | Two people can change one work order at the same time | High | Stage 0 |
| P2 | The customer of an equipment with history can be changed | High | Stage 0 |
| P3 | Record tabs stop at 100 rows | Medium | Stage 0 |
| P4 | Photos can exhaust the production rate limit | Low (local only) | Stage 0 |
| P5 | Every checklist answer returns the whole work order | Low today, high with many equipment | Stage 2 |

All were found by reading the code. None was reproduced yet; each starts with a failing test.

### P1 — The work order is not locked while it changes

`findForChange` (`apps/api/src/modules/fsm/work-order/work-order.service.ts:387`) is documented as
returning the work order "locked for the change about to be made", but runs a plain `findFirst`.
`changeStatus` (line 827) then checks the transition against what it read and updates by `id` only
(line 877). Two requests that read the same status both pass: a work order can be completed and cancelled,
with both events in its history. Notes, items, checklist answers, photos and the signature use the same
function.

**Fix:** lock the row inside the transaction. `apps/api/src/modules/company/company-guards.ts:19` already
does this with `SELECT … FOR UPDATE`. The caller's visibility filter must still apply.

### P2 — Equipment can move to another customer with its history

`update` (`apps/api/src/modules/fsm/equipment/equipment.module.ts:325`) validates that the new customer
exists and owns the address, not that the equipment has no work orders. Its history, made for the previous
customer, then shows on the new customer's equipment.

**Fix:** refuse the change when there are work orders, and say to deactivate the equipment and create
another. A real transfer between customers, keeping both histories apart, is not planned.

### P3 — Record tabs stop at 100 rows

The customer's equipment and work orders (`apps/web/app/fsm/records/customers/customers/[id]/page.tsx:58`
and `:62`) and the equipment's history (`.../equipment/[id]/page.tsx:44`) ask for one page of 100 and show
no way to reach the rest. Some choice lists use the same limit — checklists, types, profiles
(`work-order-access.ts:65`, `:81`) — and deserve the same check.

**Fix:** server-side pagination in the tabs, with the list component the product already has.

### P4 — One request per photo, always full size

Every thumbnail downloads the original, up to 5 MB. The PDF
(`apps/web/app/fsm/operations/work-orders/work-orders/_data-access/service-report.ts:35`) fetches them all
at once. The general limit is 100 requests a minute per session in production
(`apps/api/src/config/env.ts:93`) and 10,000 elsewhere, so a work order with 60 photos, opened and printed,
may be refused in production and never locally.

**Fix:** generate a small version on upload for the screens. The PDF keeps the original.

### P5 — Every checklist answer returns the whole work order

`answer` (`apps/api/src/modules/fsm/work-order/work-order-proof.service.ts:80`) reloads and returns the
complete work order, as does every other change. It is fine with one equipment; with 40 equipment and 20
items each, 800 items travel on every click.

**Fix:** in stage 2, answer only with what changed.

## Does the architecture hold?

**Yes.** There is no reason to change framework, database or ORM, or to split services. Two scenarios were
checked against the model:

| Scenario | Today | With the V2 |
|---|---|---|
| Hospital: three sites, environments, dozens of equipment, contracts, plans | Sites fit as addresses; environments are text; contracts and plans do not exist | Customer → address → environment → equipment, with several contracts and plans |
| Electronic security: cameras, recorders, alarms, warranties, documents | Equipment fits, without its own fields or documents | Fields defined by category, with no column for a line of business |

```
Customer ─ Address (site) ─ Environment ─ Equipment ─ Category (technical fields)
   ├─ Quote ─ items ──approved──> Work order
   ├─ Service contract ─ addresses / equipment / services covered, SLA, documents
   └─ Maintenance plan (contract optional)
        ├─ Routine = existing checklist template + frequency + equipment
        ├─ Planned visit ──generates──> Work order ─ several equipment ─ checklist, photos, measurements
        └─ PMOC (optional, one to one) ─ responsible people, environments, issued versions
```

| Decision | Reason |
|---|---|
| A site is the customer's `Address`; there is no "Site" entity | It already has a name, contacts and work orders. A second entity would duplicate it |
| Environments have one level, with the sector as a field | Covers "ICU, 2nd floor" without a tree to maintain |
| A category owns the technical fields | Makes the product fit any line of business without code |
| Attachments follow the `Photo` table: one owner per row, enforced by the database | The pattern exists and works (`num_nonnulls`, migration `20261218120000_fsm_proof_of_service`) |
| Plans reuse the checklist templates | One place to define what is checked |
| PMOC is a one-to-one extension of a plan | One engine for recurrence and generation |
| Contracts, plans, quotes and equipment keep a change history | Today only the work order does |

**Every new table** follows ADR 0012: a NOT NULL `companyId`, a forced row-level security policy, composite
foreign keys, an entry in `TENANT_MODELS` and an isolation test.

**Not proven:** performance with many records. It is measured with a large data set before stage 4.

## Precautions taken now

Cheap today, expensive later if the product ever has real customers.

| Subject | In the V2 |
|---|---|
| Isolation | Keep row-level security, and test it through the API with two companies |
| Files | Check the content, not the extension; serve only through the API, with the owner's permission; keep `storage.ts` as the only door, so it can be replaced |
| Personal data (LGPD) | Keep an inventory, collect only what is needed, nothing personal in logs, invented data in tests |
| Traceability | Who and when on every record that changes state |
| Secrets | In `.env` files only, never in the repository |

Retention periods, requests from data subjects and contracts with customers wait for real customers, with
legal support.

### Personal data the FSM holds today

| Data | Where |
|---|---|
| Name, document, e-mail, phone of customers and contacts | `Person`, `Contact` |
| Addresses | `Address` |
| Name, document and drawn signature of who accepted the service | `WorkOrderSignature` |
| Photos that may show people | `Photo` and its file |
| Who did what, and when | `WorkOrderEvent` |

The V2 adds contracts and documents, customer photos, technicians' skills and unavailability, and the
professional registration of the PMOC's technical responsible. The reason for an absence should be a
category at most: a health detail is sensitive data.

## Getting ready for a phone app

**Already right:** the API does not depend on the web, accepts a bearer token, and the validation rules are
in `packages/schemas`.

| Need | When |
|---|---|
| Two people editing the same record | Lock in stage 0; record version in stage 2 |
| Sending again without duplicating; when it happened apart from when it arrived | Stage 2 |
| Light answers | Stage 2 |
| PDF produced by the API | Stage 5 |
| Long session per device, partial synchronization, push, check-in | With the app |

Offline use is the app's costliest part. It is not started in the V2.
