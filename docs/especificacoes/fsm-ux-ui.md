# Oliveira FSM — how a screen is built

Short guide for anyone adding or changing an FSM screen. The look itself (colours, sizes, components and
their files) is in the Design System, [`docs/design/fsm/HANDOFF-FSM.md`](../design/fsm/HANDOFF-FSM.md); this
page only says which pattern to use and what to check. The reference screens are **customers** and **work
orders**; open them before drawing anything new.

## Which pattern

| The screen | Pattern | Copy from |
|---|---|---|
| A record with related lists (sites, equipment, orders, history) | record header + facts + **tabs** | customer, equipment |
| A record with its own data only | record header + facts + sections on **one page** | work order type, branch, catalog item |
| A record made of ordered items | one page; items as a compact list in the view, one open at a time in the form | checklist |
| A long entry with decisions that depend on each other | **steps**, with a summary beside them | work order — the only one; do not add steps elsewhere |
| A list | `EntityList` | any FSM list |

**Tabs** only when another tab would hold related information. Do not split a short form into tabs, and do
not create a tab to fill it later.

## Rules of every record

1. **View and form are two screens.** The view has no input, not even a disabled one.
2. **Same sections, same order, same spans** in both, so a person finds the field where they read the value.
3. **The page uses the full content width; a field uses what its content needs.** No `max-w-*` on a
   container, no single field across the whole row unless it is long text.
4. **One Save**, in the sticky bar, and Cancel beside it. Back is the breadcrumb.
5. **An error is a red border and a toast**; it opens the tab or the item and focuses the field. No text
   under fields; help goes in the "i".
6. **Actions follow permissions**: without the permission the button is absent, not disabled.
7. Every text is in English and Portuguese, in the catalogue (`docs/design/i18n.md`).

## A new record, step by step

The files are in [`docs/templates/new-routine.md`](../templates/new-routine.md) § 2b. In short: the view is
`RecordHeader` + `SectionCard` + `ReadOnlyField`; the form is `RecordEditor` + `SectionCard` + the fields of
`form-fields.tsx`; `loading.tsx` is `FsmRecordLoading`. A piece that does not exist yet goes into
`components/fsm/` only when a second screen needs it, and into the Design System in the same change.

## Before calling it done

- [ ] View, edit and create opened at 1920, 1366, 1024, 768 and 390: full width, no sideways scroll, nothing cut.
- [ ] English and Portuguese.
- [ ] The view has no form control.
- [ ] Save with an empty required field: border, toast and focus.
- [ ] Create, double click to open, edit, delete.
- [ ] A technician does not see the actions they cannot take, and `/edit` turns them away.
- [ ] If a shared component changed: ERP and Platform screens look the same as before.
- [ ] `HANDOFF-FSM.md` still describes what is in the code.
