import {
  isFinalStatus,
  startOfBusinessDay,
  toLocalDateTimeInput,
  type WorkOrderStatus,
} from '@oliveira/schemas';
import type { Prisma } from '../../../generated/prisma/client.js';
import { ConflictError, ForbiddenError } from '../../../shared/errors.js';

/*
 * The rules of a work order that need no database: who sees and works on which,
 * what its dates mean, when its items can change. Apart from the service so
 * they can be tested on their own (tests/unit/fsm/work-order-rules.test.ts);
 * the status machine itself is `allowedTransitions`, in packages/schemas.
 */

/**
 * Who is asking, as the work orders see it: their account (for the history),
 * their membership (are they the technician?) and their FSM permissions.
 */
export interface WorkOrderCaller {
  accountId: number;
  name: string;
  membershipId: string | null;
  can: {
    view: boolean;
    create: boolean;
    edit: boolean;
    assign: boolean;
    changeStatus: boolean;
    execute: boolean;
  };
}

/** Past its due date and not finished yet. */
export function isOverdue(
  row: { dueAt: Date | null; status: WorkOrderStatus },
  now: Date,
): boolean {
  return row.dueAt !== null && row.dueAt < now && !isFinalStatus(row.status);
}

/** `yyyy-mm-dd` of an instant in the business time zone. */
export function localDay(at: Date): string {
  return toLocalDateTimeInput(at.toISOString()).slice(0, 10);
}

export const DAY_MS = 24 * 60 * 60_000;

/** A calendar day plus `days`, as `yyyy-mm-dd` (calendar arithmetic, no time zone). */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday of the week a calendar day falls in. */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00.000Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/**
 * The list's views (`f_view`), each a shortcut the screen shows with its count:
 * unfinished without a technician, past due, scheduled today, the caller's own.
 */
export function viewWhere(
  view: unknown,
  caller: WorkOrderCaller,
  now: Date,
): Prisma.WorkOrderWhereInput {
  const unfinished = { status: { notIn: ['COMPLETED' as const, 'CANCELLED' as const] } };

  switch (view) {
    case 'unassigned':
      return { ...unfinished, assigneeMembershipId: null };
    case 'overdue':
      return { ...unfinished, dueAt: { lt: now } };
    case 'today': {
      const today = startOfBusinessDay(now);
      return { scheduledAt: { gte: today, lt: new Date(today.getTime() + DAY_MS) } };
    }
    case 'mine':
      return { assigneeMembershipId: caller.membershipId ?? '—' };
    default:
      return {};
  }
}

/** `yyyy-mm-ddThh:mm` in the caller's time + their offset (minutes, UTC − local) → the instant. */
export function toInstant(local: string, timezoneOffset: number): Date | null {
  if (local === '') {
    return null;
  }

  return new Date(new Date(`${local}:00.000Z`).getTime() + timezoneOffset * 60_000);
}

/**
 * A technician sees the work orders assigned to them; `work-order:view` sees
 * every one. Anything else is "not found", never "forbidden" — the same answer
 * as another company's work order.
 */
export function visibleTo(caller: WorkOrderCaller): Prisma.WorkOrderWhereInput {
  if (caller.can.view) {
    return {};
  }

  return { assigneeMembershipId: caller.membershipId ?? '—' };
}

export function isExecutingAssignee(
  caller: WorkOrderCaller,
  assigneeMembershipId: string | null,
): boolean {
  return (
    caller.can.execute &&
    caller.membershipId !== null &&
    caller.membershipId === assigneeMembershipId
  );
}

/** Items are recorded while the work is under way or paused, by its technician or whoever edits work orders. */
export function checkItemsEditable(
  status: WorkOrderStatus,
  caller: WorkOrderCaller,
  assigneeMembershipId: string | null,
  refusal = 'Materials and services are recorded while the work is in progress',
): void {
  if (status !== 'IN_PROGRESS' && status !== 'ON_HOLD') {
    throw new ConflictError(refusal);
  }

  if (!caller.can.edit && !isExecutingAssignee(caller, assigneeMembershipId)) {
    throw new ForbiddenError();
  }
}
