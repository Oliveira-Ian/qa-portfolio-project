import type {
  AddressWriteInput,
  ContactWriteInput,
  PersonLinkInput,
  Product,
} from '@oliveira/schemas';
import type { Prisma } from '../../generated/prisma/client.js';
import { prisma, withTransaction } from '../../config/prisma.js';
import { ConflictError, NotFoundError } from '../../shared/errors.js';
import {
  FOREIGN_KEY_VIOLATION,
  RECORD_NOT_FOUND,
  UNIQUE_CONSTRAINT_VIOLATION,
  isPrismaCode,
} from '../../shared/prisma-errors.js';
import { requireCompanyId } from '../../shared/request-context.js';
import {
  ADDRESS_ORDER,
  CONTACT_ORDER,
  syncAddresses,
  syncContacts,
} from '../address/address-sync.js';
import type { PersonRowWithRelations, PersonWriteData } from './person.mapper.js';
import {
  DOCUMENT_TAKEN,
  ERP_PERSON_WHERE,
  documentConflictMessage,
  erpRemoval,
  isErpPerson,
} from './person-usage.js';

/** A person's addresses and contact people, written as complete sets. */
export interface PersonLists {
  addresses: AddressWriteInput[];
  contacts: ContactWriteInput[];
}

const NO_LISTS: PersonLists = { addresses: [], contacts: [] };

/** What a list needs of each person: the primary address, for its city and state. */
export const PRIMARY_ADDRESS = {
  addresses: { where: { isPrimary: true }, take: 1 },
} satisfies Prisma.PersonInclude;

/** A record: both lists, primary first. */
export const FULL_RECORD = {
  addresses: { orderBy: ADDRESS_ORDER },
  contacts: { orderBy: CONTACT_ORDER },
} satisfies Prisma.PersonInclude;

const ADDRESS_IN_USE = 'An address in use by equipment or work orders cannot be removed';

type DocumentKey = Pick<PersonWriteData, 'document' | 'documentType'>;

/** Who in the company holds this document, and which products use them. */
async function findDocumentOwner({ document, documentType }: DocumentKey) {
  if (!document || !documentType) {
    return null;
  }

  const person = await prisma.person.findFirst({
    where: { document, documentType },
    select: { id: true, types: true, customer: { select: { id: true } } },
  });

  return person && { id: person.id, types: person.types, isFsmCustomer: person.customer !== null };
}

/** The refusal of a taken document, in the words of the product that tried to register it. */
export async function documentConflict(product: Product, key: DocumentKey): Promise<ConflictError> {
  return new ConflictError(documentConflictMessage(product, await findDocumentOwner(key)));
}

/**
 * What a failed write means: a taken document, an unknown person, or an address
 * still in use.
 *
 * A person's only unique constraint is `(companyId, document, documentType)`, so
 * a unique violation on a write can only mean the document is already registered
 * in this company. Two people without a document never collide: Postgres treats
 * nulls as distinct.
 */
async function translateWriteError(error: unknown, key: DocumentKey): Promise<unknown> {
  if (isPrismaCode(error, RECORD_NOT_FOUND)) {
    return new NotFoundError('Person not found');
  }
  if (isPrismaCode(error, UNIQUE_CONSTRAINT_VIOLATION)) {
    return documentConflict('ERP', key);
  }
  if (isPrismaCode(error, FOREIGN_KEY_VIOLATION)) {
    return new ConflictError(ADDRESS_IN_USE);
  }

  return error;
}

/**
 * The boundary where Prisma stops. Its error codes are translated into domain
 * errors here so nothing above has to know what `P2025` means — that's what
 * used to make `PUT`/`DELETE` on an unknown id answer 500 instead of 404.
 *
 * Every query is the caller's company's: the Prisma client scopes it and the
 * database's row-level security enforces it (docs/adr/0012). Another company's
 * id reads as "not found", exactly like an id that never existed. So does a
 * person only another product uses (`person-usage.ts`): this is the ERP's view
 * of the registry.
 */
export const personRepository = {
  findMany(
    where: Prisma.PersonWhereInput,
    orderBy: Prisma.PersonOrderByWithRelationInput[],
    skip: number,
    take: number,
  ): Promise<PersonRowWithRelations[]> {
    return prisma.person.findMany({
      where: { AND: [ERP_PERSON_WHERE, where] },
      orderBy,
      skip,
      take,
      include: PRIMARY_ADDRESS,
    });
  },

  count(where: Prisma.PersonWhereInput): Promise<number> {
    return prisma.person.count({ where: { AND: [ERP_PERSON_WHERE, where] } });
  },

  /** Four `COUNT`s and a `LIMIT 5`, in parallel — the whole cost of `/home`'s summary card. */
  async summary(): Promise<{
    total: number;
    clients: number;
    suppliers: number;
    inactive: number;
    recent: PersonRowWithRelations[];
  }> {
    const [total, clients, suppliers, inactive, recent] = await Promise.all([
      prisma.person.count({ where: ERP_PERSON_WHERE }),
      prisma.person.count({ where: { types: { has: 'CLIENT' } } }),
      prisma.person.count({ where: { types: { has: 'SUPPLIER' } } }),
      prisma.person.count({ where: { AND: [ERP_PERSON_WHERE, { active: false }] } }),
      prisma.person.findMany({
        where: ERP_PERSON_WHERE,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 5,
        include: PRIMARY_ADDRESS,
      }),
    ]);

    return { total, clients, suppliers, inactive, recent };
  },

  findById(id: string): Promise<PersonRowWithRelations | null> {
    return prisma.person.findFirst({
      where: { AND: [ERP_PERSON_WHERE, { id }] },
      include: FULL_RECORD,
    });
  },

  /** The person and its lists in one transaction — all saved or none. */
  async create(
    data: PersonWriteData,
    lists: PersonLists = NO_LISTS,
  ): Promise<PersonRowWithRelations> {
    try {
      return await withTransaction(async (tx) => {
        const companyId = requireCompanyId();
        const person = await tx.person.create({ data: { ...data, companyId } });

        await syncAddresses(tx, companyId, { personId: person.id }, lists.addresses);
        await syncContacts(tx, companyId, person.id, lists.contacts);

        return tx.person.findUniqueOrThrow({ where: { id: person.id }, include: FULL_RECORD });
      });
    } catch (error) {
      throw await translateWriteError(error, data);
    }
  },

  /**
   * Brings a person only another product uses into the ERP, by document: it
   * gets the ERP's types and nothing else on the record changes.
   */
  async link({ types, ...key }: PersonLinkInput): Promise<string> {
    const owner = await findDocumentOwner(key);

    if (!owner) {
      throw new NotFoundError('Person not found');
    }
    if (isErpPerson(owner)) {
      throw new ConflictError(DOCUMENT_TAKEN);
    }

    await prisma.person.update({ where: { id: owner.id }, data: { types } });

    return owner.id;
  },

  async update(
    id: string,
    data: PersonWriteData,
    lists: PersonLists,
  ): Promise<PersonRowWithRelations> {
    try {
      return await withTransaction(async (tx) => {
        const companyId = requireCompanyId();

        const current = await tx.person.findFirst({
          where: { AND: [ERP_PERSON_WHERE, { id }] },
          select: { document: true, documentType: true, customer: { select: { id: true } } },
        });

        if (!current) {
          throw new NotFoundError('Person not found');
        }

        // The ERP drops the document of a type that doesn't need one — but not
        // from a customer of the FSM, who is identified by it there.
        const keepsDocument = !data.document && current.customer !== null;
        const { document, documentType } = keepsDocument ? current : data;

        await tx.person.update({
          where: { id },
          data: { ...data, document: document ?? null, documentType: documentType ?? null },
        });
        await syncAddresses(tx, companyId, { personId: id }, lists.addresses);
        await syncContacts(tx, companyId, id, lists.contacts);

        return tx.person.findUniqueOrThrow({ where: { id }, include: FULL_RECORD });
      });
    } catch (error) {
      throw await translateWriteError(error, data);
    }
  },

  /**
   * Removes people from the ERP, all or nothing: an unknown id rolls the whole
   * batch back. Nothing outside the ERP changes (`person-usage.ts`): a member
   * linked to the record keeps their login and access — the account has its own
   * name, only the link goes — and a customer of the FSM stays there.
   */
  async deleteMany(ids: string[]): Promise<void> {
    await withTransaction(async (tx) => {
      const people = await tx.person.findMany({
        where: { AND: [ERP_PERSON_WHERE, { id: { in: ids } }] },
        select: { id: true, customer: { select: { id: true } } },
      });

      if (people.length !== new Set(ids).size) {
        throw new NotFoundError(
          ids.length === 1 ? 'Person not found' : 'One or more people were not found',
        );
      }

      const idsFor = (removal: ReturnType<typeof erpRemoval>) =>
        people
          .filter((person) => erpRemoval({ isFsmCustomer: person.customer !== null }) === removal)
          .map((person) => person.id);

      await tx.membership.updateMany({
        where: { personId: { in: ids } },
        data: { personId: null },
      });
      await tx.person.updateMany({ where: { id: { in: idsFor('release') } }, data: { types: [] } });
      await tx.person.deleteMany({ where: { id: { in: idsFor('delete') } } });
    });
  },
};
