import type { WorkOrderRefDto } from '@oliveira/schemas';
import { addDays, localDay } from '../work-order/work-order.rules.js';

/** What an equipment's preventive plan is made of. */
export interface PreventivePlan {
  maintenanceIntervalDays: number | null;
  /** A calendar day (`@db.Date`), which Prisma reads as midnight UTC. */
  installedAt: Date | null;
}

/**
 * The last preventive (or the installation) plus the interval, as a calendar
 * day; null without a plan. The last preventive counts from the day it was in
 * the business time zone: one finished in the evening is already tomorrow in UTC.
 */
export function nextPreventiveDate(
  plan: PreventivePlan,
  lastPreventive: Pick<WorkOrderRefDto, 'completedAt'> | null,
): string | null {
  const base = lastPreventive
    ? localDay(new Date(lastPreventive.completedAt))
    : plan.installedAt?.toISOString().slice(0, 10);

  return plan.maintenanceIntervalDays && base ? addDays(base, plan.maintenanceIntervalDays) : null;
}
