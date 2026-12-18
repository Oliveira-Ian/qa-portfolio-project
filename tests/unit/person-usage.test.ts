import { describe, expect, it } from 'vitest';
import { isRegisteredElsewhere } from '@oliveira/schemas';
import {
  documentConflictMessage,
  erpRemoval,
  fsmRemoval,
  isErpPerson,
} from '../../apps/api/src/modules/person/person-usage.js';

const onlyErp = { types: ['CLIENT'], isFsmCustomer: false };
const onlyFsm = { types: [], isFsmCustomer: true };
const both = { types: ['CLIENT'], isFsmCustomer: true };

describe('who the ERP lists', () => {
  it('its own people, shared ones included, never someone only the FSM uses', () => {
    expect([onlyErp, both, onlyFsm].map(isErpPerson)).toEqual([true, true, false]);
  });

  it('a record no product claims, so nobody becomes unreachable', () => {
    expect(isErpPerson({ types: [], isFsmCustomer: false })).toBe(true);
  });
});

describe('deleting in one product', () => {
  it('in the ERP, leaves a customer of the FSM there', () => {
    expect(erpRemoval(both)).toBe('release');
    expect(erpRemoval(onlyErp)).toBe('delete');
  });

  it('in the FSM, keeps the person while the ERP or a member uses them', () => {
    expect(fsmRemoval({ types: ['SUPPLIER'], memberCount: 0 })).toBe('keep');
    expect(fsmRemoval({ types: [], memberCount: 1 })).toBe('keep');
    expect(fsmRemoval({ types: [], memberCount: 0 })).toBe('delete');
  });
});

describe('a taken document', () => {
  it.each([
    ['ERP', 'only the FSM', onlyFsm, true],
    ['FSM', 'only the ERP', onlyErp, true],
    ['ERP', 'the ERP', onlyErp, false],
    ['ERP', 'both', both, false],
    ['FSM', 'the FSM', onlyFsm, false],
    ['FSM', 'both', both, false],
    ['FSM', 'nobody found', null, false],
  ] as const)(
    'registering in the %s, held by %s: offers it is %j',
    (product, _who, owner, offers) => {
      expect(isRegisteredElsewhere(documentConflictMessage(product, owner))).toBe(offers);
    },
  );
});
