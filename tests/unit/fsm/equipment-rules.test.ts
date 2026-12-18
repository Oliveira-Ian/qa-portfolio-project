import { describe, expect, it } from 'vitest';
import { nextPreventiveDate } from '../../../apps/api/src/modules/fsm/equipment/equipment.rules.js';

const plan = (maintenanceIntervalDays: number | null, installedAt: string | null = null) => ({
  maintenanceIntervalDays,
  installedAt: installedAt ? new Date(`${installedAt}T00:00:00.000Z`) : null,
});

describe('nextPreventiveDate', () => {
  it('counts from the last preventive, not from the installation', () => {
    expect(
      nextPreventiveDate(plan(30, '2025-01-01'), { completedAt: '2026-03-10T15:00:00.000Z' }),
    ).toBe('2026-04-09');
  });

  it('counts from the installation day before the first preventive', () => {
    expect(nextPreventiveDate(plan(90, '2026-01-01'), null)).toBe('2026-04-01');
  });

  it('uses the day it was in São Paulo when the preventive ended in the evening', () => {
    // 22:30 on March 9 in São Paulo, March 10 in UTC.
    expect(nextPreventiveDate(plan(30), { completedAt: '2026-03-10T01:30:00.000Z' })).toBe(
      '2026-04-08',
    );
  });

  it('is null without an interval, or with nothing to count from', () => {
    expect(nextPreventiveDate(plan(null, '2026-01-01'), null)).toBeNull();
    expect(nextPreventiveDate(plan(30), null)).toBeNull();
  });
});
