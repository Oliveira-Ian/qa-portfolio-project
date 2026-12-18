import { registeredElsewhereMessage, type Product } from '@oliveira/schemas';
import type { Prisma } from '../../generated/prisma/client.js';

/**
 * One registry, each product its own view of it (docs/adr/0013, addendum of
 * 2026-12-18). A `Person` is the company's single record of someone; a product
 * uses it through its own marker — the ERP through `Person.types`, the FSM
 * through a `Customer` row. A product lists, changes and deletes only the people
 * it uses, and deleting one never touches another product's record.
 */
export interface PersonUsage {
  /** The ERP's classification; empty when only another product uses the person. */
  types: readonly string[];
  isFsmCustomer: boolean;
  /** Members of the company linked to this record. */
  memberCount: number;
}

/** The ERP's people: anyone it classified, and records no other product claims. */
export const ERP_PERSON_WHERE = {
  OR: [{ types: { isEmpty: false } }, { customer: { is: null } }],
} satisfies Prisma.PersonWhereInput;

/** `ERP_PERSON_WHERE`, for a record already read. */
export function isErpPerson(usage: Pick<PersonUsage, 'types' | 'isFsmCustomer'>): boolean {
  return usage.types.length > 0 || !usage.isFsmCustomer;
}

/**
 * What deleting a person in the ERP does: `release` leaves the record to the
 * FSM and only drops the ERP's types; `delete` removes it.
 */
export function erpRemoval(usage: Pick<PersonUsage, 'isFsmCustomer'>): 'release' | 'delete' {
  return usage.isFsmCustomer ? 'release' : 'delete';
}

/** What deleting a customer in the FSM does to its person: kept while the ERP or a member uses it. */
export function fsmRemoval(usage: Pick<PersonUsage, 'types' | 'memberCount'>): 'keep' | 'delete' {
  return usage.types.length > 0 || usage.memberCount > 0 ? 'keep' : 'delete';
}

/**
 * What a taken document means to the product that tried to register it: a
 * duplicate of its own, or someone only the other product knows — whose record
 * can then be used instead of registered again.
 */
export function documentConflictMessage(
  product: Product,
  owner: Pick<PersonUsage, 'types' | 'isFsmCustomer'> | null,
): string {
  if (owner && product === 'ERP' && !isErpPerson(owner)) {
    return registeredElsewhereMessage('FSM');
  }
  if (owner && product === 'FSM' && !owner.isFsmCustomer) {
    return registeredElsewhereMessage('ERP');
  }

  return DOCUMENT_TAKEN;
}

export const DOCUMENT_TAKEN = 'A person with this document already exists';
