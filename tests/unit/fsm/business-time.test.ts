import { describe, expect, it } from 'vitest';
import {
  businessUtcOffsetMinutes,
  startOfBusinessDay,
  toLocalDateTimeInput,
} from '@oliveira/schemas';
import {
  addDays,
  localDay,
  mondayOf,
  toInstant,
} from '../../../apps/api/src/modules/fsm/work-order/work-order.rules.js';

/*
 * Every date of the FSM is São Paulo's (UTC−3), whatever the server's or the
 * browser's time zone. The risky hours are 21:00 to midnight, already the next
 * day in UTC.
 */
describe('the business time zone', () => {
  it('shows an instant in São Paulo', () => {
    expect(toLocalDateTimeInput('2026-03-10T12:00:00.000Z')).toBe('2026-03-10T09:00');
    expect(toLocalDateTimeInput('2026-03-11T02:59:00.000Z')).toBe('2026-03-10T23:59');
    expect(toLocalDateTimeInput('2026-03-11T03:00:00.000Z')).toBe('2026-03-11T00:00');
    expect(toLocalDateTimeInput(null)).toBe('');
  });

  it('is three hours behind UTC, seconds ignored', () => {
    expect(businessUtcOffsetMinutes(new Date('2026-03-10T12:00:59.999Z'))).toBe(180);
  });

  it('follows the daylight saving time of past years', () => {
    expect(businessUtcOffsetMinutes(new Date('2018-12-10T12:00:00.000Z'))).toBe(120);
  });

  it('starts the day at midnight in São Paulo, also late in the evening', () => {
    const midnight = '2026-03-10T03:00:00.000Z';

    expect(startOfBusinessDay(new Date('2026-03-10T03:00:00.000Z')).toISOString()).toBe(midnight);
    expect(startOfBusinessDay(new Date('2026-03-11T02:59:59.000Z')).toISOString()).toBe(midnight);
  });

  it('reads the day of an instant', () => {
    expect(localDay(new Date('2026-01-01T02:00:00.000Z'))).toBe('2025-12-31');
  });
});

describe('toInstant', () => {
  it('turns the local time of the form into the instant', () => {
    expect(toInstant('2026-03-10T22:30', 180)?.toISOString()).toBe('2026-03-11T01:30:00.000Z');
  });

  it('gives back what the form shows', () => {
    const local = '2026-12-31T23:45';

    expect(toLocalDateTimeInput(toInstant(local, 180)!.toISOString())).toBe(local);
  });

  it('is null without a date', () => {
    expect(toInstant('', 180)).toBeNull();
  });
});

describe('calendar arithmetic', () => {
  it('crosses months, years and leap days', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it.each([
    ['2026-03-09', '2026-03-09'],
    ['2026-03-11', '2026-03-09'],
    ['2026-03-15', '2026-03-09'],
    ['2026-01-01', '2025-12-29'],
  ])('the week of %s starts on Monday %s', (day, monday) => {
    expect(mondayOf(day)).toBe(monday);
  });
});
