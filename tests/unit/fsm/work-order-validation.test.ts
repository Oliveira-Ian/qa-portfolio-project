import { describe, expect, it } from 'vitest';
import {
  workOrderItemWriteSchema,
  workOrderNoteSchema,
  workOrderRequestSchema,
  workOrderStatusChangeSchema,
  workOrderWriteSchema,
} from '@oliveira/schemas';
import { issuesOf, workOrderInput } from './fixtures.js';

const check = (patch: Parameters<typeof workOrderInput>[0]) =>
  issuesOf(workOrderWriteSchema.safeParse(workOrderInput(patch)));

describe('workOrderWriteSchema', () => {
  it('accepts a work order with only the required fields', () => {
    expect(check({})).toEqual([]);
  });

  it.each([
    ['customerId', 'Customer is required'],
    ['typeId', 'Type is required'],
    ['title', 'Title is required'],
  ] as const)('requires %s, and blanks do not count', (field, message) => {
    expect(check({ [field]: '   ' })).toEqual([`${field}: ${message}`]);
  });

  it('limits the title to 160 characters', () => {
    expect(check({ title: 'a'.repeat(160) })).toEqual([]);
    expect(check({ title: 'a'.repeat(161) })).toHaveLength(1);
  });

  it('refuses a due date before the visit, and accepts the same moment', () => {
    const scheduledAt = '2026-03-10T09:00';

    expect(check({ scheduledAt, dueAt: '2026-03-10T08:59' })).toEqual([
      'dueAt: The due date cannot be before the scheduled date',
    ]);
    expect(check({ scheduledAt, dueAt: scheduledAt })).toEqual([]);
  });

  it('accepts a due date without a visit', () => {
    expect(check({ dueAt: '2026-03-10T09:00' })).toEqual([]);
  });

  it.each(['10/03/2026', '2026-03-10', '2026-03-10T09:00:00Z'])('refuses the date %s', (date) => {
    expect(check({ scheduledAt: date })).toEqual(['scheduledAt: Invalid date']);
  });

  it.each(['', '1', '10080'])('accepts a duration of "%s"', (estimatedMinutes) => {
    expect(check({ estimatedMinutes })).toEqual([]);
  });

  it.each(['0', '-5', '1.5', '10081', 'abc'])('refuses a duration of "%s"', (estimatedMinutes) => {
    expect(check({ estimatedMinutes })).toEqual(['estimatedMinutes: Invalid duration']);
  });

  it('refuses an unknown priority', () => {
    expect(check({ priority: 'CRITICAL' as never })).toHaveLength(1);
  });

  it('takes the time zone offset as whole minutes of a real time zone', () => {
    const isValid = (timezoneOffset: number) =>
      workOrderRequestSchema.safeParse({ values: workOrderInput(), timezoneOffset }).success;

    expect([180, -840, 841, 90.5].map(isValid)).toEqual([true, true, false, false]);
  });
});

describe('workOrderStatusChangeSchema', () => {
  const change = (value: object) => issuesOf(workOrderStatusChangeSchema.safeParse(value));

  it.each(['ON_HOLD', 'CANCELLED'])('%s needs a reason', (to) => {
    expect(change({ to })).toEqual(['reason: A reason is required']);
    expect(change({ to, reason: '   ' })).toEqual(['reason: A reason is required']);
    expect(change({ to, reason: 'Waiting for a part' })).toEqual([]);
  });

  it('COMPLETED needs the work done; a reason is not enough', () => {
    const missing = ['resolution: Describe the work done to complete the work order'];

    expect(change({ to: 'COMPLETED' })).toEqual(missing);
    expect(change({ to: 'COMPLETED', reason: 'Done' })).toEqual(missing);
    expect(change({ to: 'COMPLETED', resolution: 'Compressor replaced' })).toEqual([]);
  });

  it('IN_PROGRESS needs nothing', () => {
    expect(change({ to: 'IN_PROGRESS' })).toEqual([]);
  });
});

describe('workOrderItemWriteSchema', () => {
  const isValid = (quantity: string) =>
    workOrderItemWriteSchema.safeParse({ catalogItemId: 'item-1', quantity }).success;

  it.each(['1', '0.5', '1.125', '999999999'])('accepts a quantity of %s', (quantity) => {
    expect(isValid(quantity)).toBe(true);
  });

  it.each(['', '0', '0.000', '-1', '1,5', '1.1234', 'two'])('refuses "%s"', (quantity) => {
    expect(isValid(quantity)).toBe(false);
  });

  it('needs a product or service', () => {
    expect(
      issuesOf(workOrderItemWriteSchema.safeParse({ catalogItemId: '', quantity: '1' })),
    ).toEqual(['catalogItemId: Choose a product or service']);
  });
});

describe('workOrderNoteSchema', () => {
  it('refuses a blank note and trims a real one', () => {
    expect(issuesOf(workOrderNoteSchema.safeParse({ message: '  ' }))).toEqual([
      'message: Write the note',
    ]);
    expect(workOrderNoteSchema.parse({ message: ' Arrived ' })).toEqual({ message: 'Arrived' });
  });
});
