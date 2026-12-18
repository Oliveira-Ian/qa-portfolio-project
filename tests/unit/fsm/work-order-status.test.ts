import { describe, expect, it } from 'vitest';
import {
  WORK_ORDER_STATUSES,
  allowedTransitions,
  isFinalStatus,
  isPlanningStatus,
  planningStatus,
  type WorkOrderActor,
  type WorkOrderStatus,
} from '@oliveira/schemas';

const MANAGER: WorkOrderActor = { canChangeStatus: true, isExecutingAssignee: false };
const ASSIGNEE: WorkOrderActor = { canChangeStatus: false, isExecutingAssignee: true };
const NOBODY: WorkOrderActor = { canChangeStatus: false, isExecutingAssignee: false };

describe('allowedTransitions', () => {
  // The spec's table (docs/especificacoes/fsm-v1.md, "Statuses"), written out on purpose.
  const table: [WorkOrderStatus, WorkOrderStatus[], WorkOrderStatus[]][] = [
    ['OPEN', ['IN_PROGRESS', 'CANCELLED'], ['IN_PROGRESS']],
    ['SCHEDULED', ['IN_PROGRESS', 'CANCELLED'], ['IN_PROGRESS']],
    ['IN_PROGRESS', ['ON_HOLD', 'COMPLETED', 'CANCELLED'], ['ON_HOLD', 'COMPLETED']],
    ['ON_HOLD', ['IN_PROGRESS', 'CANCELLED'], ['IN_PROGRESS']],
    ['COMPLETED', [], []],
    ['CANCELLED', [], []],
  ];

  it('covers every status', () => {
    expect(table.map(([status]) => status).sort()).toEqual([...WORK_ORDER_STATUSES].sort());
  });

  it.each(table)('%s, with a technician: a manager may go to %j', (from, byManager) => {
    expect(allowedTransitions(from, MANAGER, true)).toEqual(byManager);
  });

  it.each(table)('%s: its technician never cancels', (from, _byManager, byTechnician) => {
    expect(allowedTransitions(from, ASSIGNEE, true)).toEqual(byTechnician);
  });

  it.each(WORK_ORDER_STATUSES)('%s: nothing without permission', (from) => {
    expect(allowedTransitions(from, NOBODY, true)).toEqual([]);
  });

  it.each(WORK_ORDER_STATUSES)('%s: never starts without a technician', (from) => {
    expect(allowedTransitions(from, MANAGER, false)).not.toContain('IN_PROGRESS');
  });

  it('still cancels a work order without a technician', () => {
    expect(allowedTransitions('OPEN', MANAGER, false)).toEqual(['CANCELLED']);
  });
});

describe('planningStatus', () => {
  it.each([
    ['tech-1', '2026-03-10T09:00', 'SCHEDULED'],
    ['tech-1', null, 'OPEN'],
    [null, '2026-03-10T09:00', 'OPEN'],
    [null, null, 'OPEN'],
  ] as const)('technician %s and date %s: %s', (technician, date, expected) => {
    expect(planningStatus(technician, date)).toBe(expected);
  });
});

describe('status groups', () => {
  it('only completed and cancelled are final', () => {
    expect(WORK_ORDER_STATUSES.filter(isFinalStatus)).toEqual(['COMPLETED', 'CANCELLED']);
  });

  it('only open and scheduled are planning', () => {
    expect(WORK_ORDER_STATUSES.filter(isPlanningStatus)).toEqual(['OPEN', 'SCHEDULED']);
  });
});
