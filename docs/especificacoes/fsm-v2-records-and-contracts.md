# Oliveira FSM V2 — records, work orders, contracts, plans and quotes

The direction for stages 1 to 4 and 8 of the [roadmap](fsm-v2.md). Entity and field names are proposals; the
specification of each feature settles them. PMOC has [its own document](fsm-v2-pmoc.md).

Common to everything here: the tables follow ADR 0012, each module brings its permissions
(`<module>:view`, `:create`, `:edit`, `:delete`), and the screens use the V1's list, record and form
patterns.

## Customers

| Addition | Detail |
|---|---|
| Photo or logo | One image, shown on the record and the list |
| Documents tab | File, type, name, optional expiry date, who sent it and when |
| Environments | Managed from each address |
| Contracts, plans and quotes | Tabs that appear with their stage, paginated on the server |

An address stays what it is: the customer's site.

## Documents

One `Attachment` table with the rules of `Photo`: one owner per row, enforced by the database. Owners arrive
with their stages: customer and equipment, then contract, PMOC and quote.

- **Accepted:** PDF, JPEG and PNG, recognized by content. Not accepted: SVG, HTML, Office files.
- **Access:** through the API only, with the permission of the owner. A contract's document requires the
  permission to see contracts, even when reached from the customer.
- **Expiry:** optional. What expires soon is listed; nothing is blocked.
- **Deleting:** requires the owner's edit permission and is recorded in the owner's history.

`Photo` stays apart. It has stages, captions and a link to checklist items, which a document does not.

## Equipment

### Categories and technical fields

A category (`EquipmentCategory`) defines which fields its equipment has:

| Field type | Example |
|---|---|
| Text | Refrigerant gas |
| Number with unit | Capacity: 60,000 BTU/h |
| Choice | Voltage: 127 V, 220 V, 380 V |
| Date | Last battery change |

- A field may be required. Making it required affects the next save, not what exists.
- Removing a field in use hides it and keeps the stored values.
- Manufacturer, model, serial number, tag and warranty stay as columns: every equipment has them.
- Values are validated by `packages/schemas`, in the form and in the API.

**Conversion:** every distinct text in `Equipment.category` becomes a category of its company. Differences
of upper case and outer spaces are merged; anything else is kept apart for the user to merge.

### Environments

`Environment`: address, name, sector (text), and later the data PMOC needs (area, occupants, thermal load).
An equipment may have an environment, which must belong to its address. `Equipment.location` remains for the
exact spot: "above the door".

### QR code and labels

**Feasible at no cost.** [`qrcode`](https://github.com/soldair/node-qrcode) (MIT, 1.5.4 on npm when
checked) produces SVG and PNG on the machine: no external API, no price per code.

| Works in the V2 | Prepared, not simulated |
|---|---|
| A permanent, random code per equipment, unique in the company | An optional public address in the configuration |
| Label with the QR, the code in text, the tag and the name | Empty: the QR holds only the code. Filled in later: it holds a link with the code |
| Printing one or several labels | |
| Finding the equipment by typing the code or with a USB reader | |

- A QR pointing at `localhost` opens only on the machine that serves it. That is why the code, not an
  address, identifies the equipment. Labels already printed keep working in the search.
- The code is an identifier, not a credential: it grants nothing without sign-in and permission.
- Reading with a phone camera waits for a reachable address or the app. The screen does not offer it.

## Work orders with several equipment

- `WorkOrderEquipment` joins a work order to its equipment, with a result: pending, done, or not done with a
  reason.
- Checklist items, photos and materials may point to one of them. Without it, they belong to the whole visit.
- All equipment belongs to the work order's customer. Different addresses on one work order are refused.
- The checklist is copied once per equipment.
- Completing requires a result for every equipment. Required items apply only to what was done.
- Only equipment marked as done renews its preventive date.
- With one equipment, the screen is the same as today's. With several, it becomes a list with progress, and
  each opens its own checklist.

**Migration, in one stage:** create the table, copy every `equipmentId`, link the existing checklist items
and photos, compare the counts, change the reads, drop the column. Two sources of truth never reach
`develop`.

## Service contracts

Entity `ServiceContract`. It is **operational**: it says what to do and by when. It does not bill.

| Group | Data |
|---|---|
| Identification | Number, customer, name, start, end, status, internal responsible, documents |
| Coverage | All the customer's addresses, some of them, or specific equipment |
| Services | Work order types and catalog items, included or excluded |
| SLA | Response and resolution hours, by priority |
| Reference | Monthly value, adjustment index and month. Information only |

- **Status:** draft, active, suspended, ended. "Expired" and "expiring" are calculated from the dates.
- **Suggestion:** a new work order suggests the active contract that covers it. With more than one, the
  user chooses.
- **Outside the contract:** the work order shows a warning. It never blocks; the operation decides.
- **Due date:** the contract suggests it first, then the work order type, as today.
- **Renewal:** creates a new term linked to the previous one. Work orders stay with the term they were
  opened under.
- **Values:** a separate permission, applied in the API answer.

Response time needs a starting point. The V2 counts calendar hours from the opening; business hours and
holidays are decided in the specification, because they change every number.

## Maintenance plans

A plan belongs to a customer and may belong to a contract.

| Part | What it is |
|---|---|
| Routine | Checklist template + frequency + the equipment it applies to |
| Planned visit | A date on which one or more routines are due |
| Work order | Opened from a planned visit, some days ahead |

- **One engine.** Corrective work orders are opened by hand as today; preventive ones come from a plan.
  PMOC uses the same engine.
- **Same date, one visit.** The monthly and the quarterly routines share the work order.
- **No duplicates.** A unique key per plan and date, in the database; generating is safe to repeat.
- **Forecast is not a promise.** Changing a plan recalculates the visits that have no work order yet. Those
  that have one are not touched.
- **Skipping or moving** a visit requires a reason and stays in the history.

**Process:** runs inside the local API, at start and periodically, and also by a button. Nobody is signed
in, so it needs a company context and an author. The `SYSTEM` account role already exists and cannot sign
in (ADR 0018). It goes through the companies one at a time, each in its own transaction and context. The
details are an ADR of stage 4.

**`maintenanceIntervalDays`** remains for equipment without a plan. With one, the date shown comes from the
plan, so there are never two answers.

## Quotes

For internal use, complete: create, edit, view, items, services, materials, values, conditions, validity
and PDF.

| Group | Data |
|---|---|
| Header | Number, customer, address, equipment (optional), validity, responsible |
| Items | From the catalog or typed, quantity, unit, price, discount |
| Totals | Subtotal, discount in value or percentage, total |
| Text | Conditions, notes for the customer, internal notes (never on the PDF) |

```
Draft → Sent → Approved → Converted into a work order
             └→ Rejected
```

- **"Sent"** means the user delivered the PDF by their own means. The system sends nothing.
- **Approval is recorded by the team:** who approved at the customer, when, by which means, with an optional
  document. The screen calls it a recorded answer, never a digital approval or signature.
- **Expired** is calculated from the validity.
- **Revision:** changing a sent quote creates a new one. The PDF already sent is kept as it was.
- **Conversion:** customer, address, equipment and items go to the work order, linked both ways. A quote is
  converted once.
- **Calculation:** decimals, never floating point. One rounding rule, in `packages/schemas`, used by the
  screen, the API and the PDF.
- **Out:** taxes, payment, invoices, public link.

## Stock

Balance per branch and per technician, made only of movements: entry, withdrawal by a work order, transfer,
adjustment with a reason. The balance is never typed. Cancelling a work order returns what it took. Serial
numbers, batches and purchases are out.

## History

Contracts, plans, quotes, PMOC and equipment record who changed what and when, with the author's name as it
was, like `WorkOrderEvent`. It is append-only.
