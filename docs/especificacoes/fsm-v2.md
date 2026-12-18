# Oliveira FSM V2 — map of what may come next

**Status: a map, not a specification.** Nothing here is approved or started; the product owner
chooses the order, and each chosen part gets its own specification first. The V1 is
[fsm-v1.md](fsm-v1.md).

## How the V1 compares

Read on 2026-12-18 from the products' public pages only (sources at the end). "Not found" means the
pages read do not mention it, not that the product lacks it.

| Routine | Auvo | Field Control | Oliveira FSM V1 |
|---|---|---|---|
| Checklist per type of service, with required items that block closing | Yes | Yes | Yes |
| Measurement with an expected range | Yes | Not found | Yes, flagged when outside |
| Photo on a checklist item | Yes | Yes, up to 15 per question, and video | Yes, no video |
| Before and after photos with caption | Yes, with date and location | Yes, with a watermark | Yes: before, during, after; date only |
| Customer's signature with name and document | Yes | Details not found | Yes |
| Reason when nobody can sign | Not found | Not found | Yes |
| Branded PDF report | Yes | Yes | Yes, with the company's name; no logo |
| Report sent to the customer | Link, e-mail, WhatsApp | E-mail | **No** — opened and sent by hand |
| Equipment history | Yes | Yes | Yes, with photos and next preventive |
| QR label on the equipment | Yes | Yes | **No** |
| Recurring maintenance (PMOC) | Yes | Recurrence under contracts | **Partly** — the next date is computed, the work order is opened by hand |
| Calendar or timeline per technician | Yes, and a map | Routes | **Partly** — today's dispatch on the dashboard |
| Quote that becomes a work order | Yes | Quotes | **No** |
| Stock | Yes | Yes | **No** |
| Customer area and tickets | Yes | Customer area | **No** |
| Location check-in, travel time | Yes | Routes | **No** |
| Satisfaction survey | Yes | Yes (NPS) | **No** |
| SLA and indicators | MTTR, MTBF, SLA | SLA add-on | **Partly** — target hours per type and overdue |
| Expenses | Yes | Yes | **No** |
| App for phones, working offline | Yes | Yes | **No** — postponed by the product owner |

## Proposed order

Each part is useful alone. Effort is relative: S, M or L.

| # | Part | Why here | Builds on | Effort |
|---|---|---|---|---|
| 1 | **Recurring maintenance**: a plan per equipment that opens its preventive work orders ahead of time, with the checklist | The largest gap in daily use; both competitors have it | `maintenanceIntervalDays`, types, checklists | L |
| 2 | **Schedule board**: day and week per technician, drag to assign and reschedule, overlap warning | Recurring work fills the schedule; the list stops being enough | Scheduled date, estimated minutes | L |
| 3 | **Quick wins**: duplicate a work order; reopen a finished one with a reason; company logo on the report; QR label for the equipment | Small, and people ask for them every day | Existing screens | S each |
| 4 | **Report to the customer**: a private link that expires, then e-mail | Ends the manual sending. Useful only once the system is hosted | The PDF, the e-mail seam (ADR 0006) | M |
| 5 | **Indicators**: average time to repair, first-visit resolution, on-time rate, checklist items that fail most | The data is already being recorded | Events, checklist answers | M |
| 6 | **Quotes** approved by the customer that become a work order | Opens the commercial side; needs prices the V1 only references | Catalog | L |
| 7 | **Customer requests**: a page where the customer asks for service and follows it | Needs hosting and an access model for people outside the company | Customers, contacts | L |
| 8 | **Stock**: balance per branch and per technician, reduced by what a work order uses | Useful once materials are recorded with discipline | Catalog, recorded items | L |
| 9 | Satisfaction survey, expenses, contracts with SLA | Each depends on one of the parts above | 4, 6 | M each |
| 10 | Location check-in, travel time, offline use | Only make sense on the phone | The postponed app | L |

**Recommendation:** 1, then 2, with 3 in between as short deliveries.

## Decisions each part needs from the product owner

- **Recurring maintenance:** by calendar or counted from the last service done? How far ahead are
  work orders opened? Should it follow the legal PMOC document, or only the schedule?
- **Schedule board:** are work orders outside working hours refused or only warned about?
- **Reopening:** who may do it, and does the customer have to sign again?
- **Report link:** how long does it work, and can it be revoked?
- **Quotes:** taxes and discounts, or only a total?

## Sources

- Auvo: [home](https://www.auvo.com/), [Auvo Service](https://www.auvo.com/auvo-service),
  [digital work order](https://www.auvo.com/ordem-servico-digital),
  [field app](https://www.auvo.com/app-de-campo), [PMOC](https://www.auvo.com/pmoc),
  [help centre](https://www.auvo.com/central-de-ajuda).
- Field Control: [features](https://fieldcontrol.com.br/funcionalidades.html),
  [modules](https://fieldcontrol.com.br/modulos.html), and its two apps on the App Store
  (id1224737324, id1445764147).

Not confirmed: official prices; conditional questions in either product; how Auvo reopens or duplicates
a work order.
