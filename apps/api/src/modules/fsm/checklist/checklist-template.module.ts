import type { FastifyInstance } from 'fastify';
import {
  checklistTemplateWriteSchema,
  parseChecklistOptions,
  type ChecklistQuestion,
  type ChecklistTemplateDto,
  type ChecklistTemplateItemInput,
  type ChecklistTemplateWriteInput,
  type PaginatedResult,
} from '@oliveira/schemas';
import type { ChecklistTemplateItem, Prisma } from '../../../generated/prisma/client.js';
import { prisma, withTransaction, type TransactionClient } from '../../../config/prisma.js';
import { ConflictError, NotFoundError } from '../../../shared/errors.js';
import {
  buildFiltersWhere,
  resolveSort,
  toSkipTake,
  type FilterFieldMap,
} from '../../../shared/list-query.js';
import {
  FOREIGN_KEY_VIOLATION,
  RECORD_NOT_FOUND,
  UNIQUE_CONSTRAINT_VIOLATION,
  isPrismaCode,
} from '../../../shared/prisma-errors.js';
import { requireCompanyId } from '../../../shared/request-context.js';
import { requireAnyOf, requirePermission } from '../../auth/authorize.js';
import { fsmPlugin, registerCrudRoutes, type CrudService } from '../crud-routes.js';

/**
 * The checklists a company writes, each with its items in order, and copying
 * one into a work order. They are set up with the work order types — the same
 * permission, `work-order-type:manage`.
 */

const FILTERS: FilterFieldMap = {
  name: { field: 'name', kind: 'text' },
  active: { field: 'active', kind: 'boolean' },
};

const SORTS: Record<string, string> = { name: 'name', active: 'active', createdAt: 'createdAt' };

const INCLUDE = {
  items: { orderBy: { position: 'asc' } },
  types: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
} satisfies Prisma.ChecklistTemplateInclude;

type Row = Prisma.ChecklistTemplateGetPayload<{ include: typeof INCLUDE }>;

/** The question an item asks — the template's, or a work order's copy of it. */
export function toQuestion(
  row: Omit<ChecklistTemplateItem, 'id' | 'companyId' | 'templateId' | 'position'>,
): ChecklistQuestion {
  return {
    type: row.type,
    label: row.label,
    help: row.help,
    required: row.required,
    requiresPhoto: row.requiresPhoto,
    options: row.options,
    unit: row.unit,
    min: row.min === null ? null : row.min.toString(),
    max: row.max === null ? null : row.max.toString(),
  };
}

function toDto(row: Row): ChecklistTemplateDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    active: row.active,
    items: row.items.map(toQuestion),
    itemCount: row.items.length,
    types: row.types,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Only what the item's type uses is kept: a range on a text item would mean nothing. */
function toItemData(item: ChecklistTemplateItemInput, position: number) {
  const isNumber = item.type === 'NUMBER';

  return {
    position,
    type: item.type,
    label: item.label,
    help: item.help || null,
    required: item.required,
    requiresPhoto: item.type === 'PHOTO' || item.requiresPhoto,
    options: item.type === 'CHOICE' ? parseChecklistOptions(item.options) : [],
    unit: isNumber ? item.unit || null : null,
    min: isNumber && item.min !== '' ? item.min : null,
    max: isNumber && item.max !== '' ? item.max : null,
  };
}

async function writeItems(
  tx: TransactionClient,
  templateId: string,
  items: ChecklistTemplateItemInput[],
): Promise<void> {
  await tx.checklistTemplateItem.deleteMany({ where: { templateId } });
  await tx.checklistTemplateItem.createMany({
    data: items.map((item, index) => ({
      ...toItemData(item, index),
      companyId: requireCompanyId(),
      templateId,
    })),
  });
}

/**
 * Gives a work order the items of a template, in place of the ones it has.
 * `null` (or an inactive template) leaves it without a checklist.
 */
export async function copyChecklist(
  tx: TransactionClient,
  workOrderId: string,
  templateId: string | null,
): Promise<string | null> {
  const template = templateId
    ? await tx.checklistTemplate.findFirst({
        where: { id: templateId, active: true },
        include: INCLUDE,
      })
    : null;

  await tx.workOrderChecklistItem.deleteMany({ where: { workOrderId } });

  if (template) {
    await tx.workOrderChecklistItem.createMany({
      data: template.items.map((item) => ({
        ...toQuestion(item),
        companyId: item.companyId,
        workOrderId,
        position: item.position,
      })),
    });
  }

  await tx.workOrder.update({
    where: { id: workOrderId },
    data: { checklistName: template?.name ?? null },
  });

  return template?.name ?? null;
}

function translate(error: unknown): unknown {
  if (isPrismaCode(error, RECORD_NOT_FOUND)) {
    return new NotFoundError('Checklist not found');
  }
  if (isPrismaCode(error, UNIQUE_CONSTRAINT_VIOLATION)) {
    return new ConflictError('A checklist with this name already exists');
  }
  if (isPrismaCode(error, FOREIGN_KEY_VIOLATION)) {
    return new ConflictError('This checklist is used by a work order type. Deactivate it instead.');
  }

  return error;
}

export const checklistTemplateService: CrudService<
  ChecklistTemplateWriteInput,
  ChecklistTemplateDto
> = {
  async list(query, raw): Promise<PaginatedResult<ChecklistTemplateDto>> {
    const where: Prisma.ChecklistTemplateWhereInput = {
      AND: [
        query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {},
        buildFiltersWhere(raw, FILTERS) as Prisma.ChecklistTemplateWhereInput,
      ],
    };
    const orderBy = resolveSort(
      query.sortBy,
      query.sortOrder,
      SORTS,
      { name: 'asc' },
      { id: 'asc' },
    ) as Prisma.ChecklistTemplateOrderByWithRelationInput[];
    const [rows, total] = await Promise.all([
      prisma.checklistTemplate.findMany({
        where,
        orderBy,
        include: INCLUDE,
        ...toSkipTake(query),
      }),
      prisma.checklistTemplate.count({ where }),
    ]);

    return { items: rows.map(toDto), total, page: query.page, pageSize: query.pageSize };
  },

  async getById(id) {
    const row = await prisma.checklistTemplate.findUnique({ where: { id }, include: INCLUDE });

    if (!row) {
      throw new NotFoundError('Checklist not found');
    }

    return toDto(row);
  },

  async create({ items, name, description, active }) {
    try {
      return await withTransaction(async (tx) => {
        const { id } = await tx.checklistTemplate.create({
          data: { companyId: requireCompanyId(), name, description: description || null, active },
        });
        await writeItems(tx, id, items);

        return toDto(
          await tx.checklistTemplate.findUniqueOrThrow({ where: { id }, include: INCLUDE }),
        );
      });
    } catch (error) {
      throw translate(error);
    }
  },

  /** Work orders already opened keep the items they got. */
  async update(id, { items, name, description, active }) {
    try {
      return await withTransaction(async (tx) => {
        await tx.checklistTemplate.update({
          where: { id },
          data: { name, description: description || null, active },
        });
        await writeItems(tx, id, items);

        return toDto(
          await tx.checklistTemplate.findUniqueOrThrow({ where: { id }, include: INCLUDE }),
        );
      });
    } catch (error) {
      throw translate(error);
    }
  },

  async removeMany(ids) {
    try {
      await withTransaction(async (tx) => {
        for (const id of ids) {
          await tx.checklistTemplate.delete({ where: { id } });
        }
      });
    } catch (error) {
      throw translate(error);
    }
  },
};

export async function checklistTemplateRoutes(app: FastifyInstance) {
  fsmPlugin(app);

  const manage = requirePermission('FSM', 'work-order-type:manage');

  registerCrudRoutes(app, {
    tag: 'checklists',
    service: checklistTemplateService,
    writeSchema: checklistTemplateWriteSchema,
    guards: {
      // Whoever edits a work order may give it another checklist.
      read: requireAnyOf(manage, requirePermission('FSM', 'work-order:edit')),
      create: manage,
      edit: manage,
      delete: manage,
    },
    deletedMessage: (count) => (count === 1 ? 'Checklist deleted' : `${count} checklists deleted`),
  });
}
