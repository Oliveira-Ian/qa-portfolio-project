import { describe, expect, it } from 'vitest';
import type { WorkOrderStatus } from '@oliveira/schemas';
import {
  checkItemsEditable,
  isExecutingAssignee,
  isOverdue,
  viewWhere,
  visibleTo,
} from '../../../apps/api/src/modules/fsm/work-order/work-order.rules.js';
import { ConflictError, ForbiddenError } from '../../../apps/api/src/shared/errors.js';
import { manager, technician } from './fixtures.js';

const NOW = new Date('2026-03-10T15:00:00.000Z');
const JUST_BEFORE = new Date(NOW.getTime() - 1);

describe('isOverdue', () => {
  it.each([
    ['OPEN', true],
    ['SCHEDULED', true],
    ['IN_PROGRESS', true],
    ['ON_HOLD', true],
    ['COMPLETED', false],
    ['CANCELLED', false],
  ] as const)('%s past its due date: %s', (status, expected) => {
    expect(isOverdue({ status, dueAt: JUST_BEFORE }, NOW)).toBe(expected);
  });

  it('not at the exact moment, nor without a due date', () => {
    expect(isOverdue({ status: 'OPEN', dueAt: NOW }, NOW)).toBe(false);
    expect(isOverdue({ status: 'OPEN', dueAt: null }, NOW)).toBe(false);
  });
});

describe('who sees a work order', () => {
  it('whoever has work-order:view sees every one', () => {
    expect(visibleTo(manager)).toEqual({});
  });

  it('a technician sees only their own', () => {
    expect(visibleTo(technician('tech-1'))).toEqual({ assigneeMembershipId: 'tech-1' });
  });

  it('a caller without a membership matches nothing, not the unassigned ones', () => {
    expect(visibleTo(technician(null)).assigneeMembershipId).toEqual(expect.any(String));
  });
});

describe('isExecutingAssignee', () => {
  it('is the technician of that work order', () => {
    expect(isExecutingAssignee(technician('tech-1'), 'tech-1')).toBe(true);
    expect(isExecutingAssignee(technician('tech-1'), 'tech-2')).toBe(false);
  });

  it('never on an unassigned work order, even without a membership', () => {
    expect(isExecutingAssignee(technician(null), null)).toBe(false);
  });

  it('needs the permission to execute', () => {
    expect(isExecutingAssignee(manager, 'manager-1')).toBe(false);
  });
});

describe('checkItemsEditable', () => {
  const asAssignee = (status: WorkOrderStatus) => () =>
    checkItemsEditable(status, technician('tech-1'), 'tech-1');

  it.each(['IN_PROGRESS', 'ON_HOLD'] as const)('%s takes items', (status) => {
    expect(asAssignee(status)).not.toThrow();
  });

  it.each(['OPEN', 'SCHEDULED', 'COMPLETED', 'CANCELLED'] as const)('%s does not', (status) => {
    expect(asAssignee(status)).toThrow(ConflictError);
  });

  it('refuses another technician, accepts whoever edits work orders', () => {
    expect(() => checkItemsEditable('IN_PROGRESS', technician('tech-2'), 'tech-1')).toThrow(
      ForbiddenError,
    );
    expect(() => checkItemsEditable('IN_PROGRESS', manager, 'tech-1')).not.toThrow();
  });
});

describe('viewWhere', () => {
  const unfinished = { status: { notIn: ['COMPLETED', 'CANCELLED'] } };

  it('unassigned and overdue leave finished work orders out', () => {
    expect(viewWhere('unassigned', manager, NOW)).toEqual({
      ...unfinished,
      assigneeMembershipId: null,
    });
    expect(viewWhere('overdue', manager, NOW)).toEqual({ ...unfinished, dueAt: { lt: NOW } });
  });

  it('today is the day in São Paulo, from midnight to midnight', () => {
    // 22:00 on March 10 in São Paulo, March 11 in UTC.
    expect(viewWhere('today', manager, new Date('2026-03-11T01:00:00.000Z'))).toEqual({
      scheduledAt: {
        gte: new Date('2026-03-10T03:00:00.000Z'),
        lt: new Date('2026-03-11T03:00:00.000Z'),
      },
    });
  });

  it('mine are the ones assigned to the caller', () => {
    expect(viewWhere('mine', manager, NOW)).toEqual({ assigneeMembershipId: 'manager-1' });
  });

  it('anything else filters nothing', () => {
    expect(viewWhere(undefined, manager, NOW)).toEqual({});
    expect(viewWhere('nonsense', manager, NOW)).toEqual({});
  });
});
