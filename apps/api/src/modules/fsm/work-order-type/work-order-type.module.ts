import type { FastifyInstance } from 'fastify';
import {
  workOrderTypeWriteSchema,
  type PaginatedResult,
  type WorkOrderTypeDto,
  type WorkOrderTypeWriteInput,
} from '@oliveira/schemas';
import type { Prisma, WorkOrderType } from '../../../generated/prisma/client.js';
import { prisma, withTransaction } from '../../../config/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors.js';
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
import { fsmPlugin, orNull, registerCrudRoutes, type CrudService } from '../crud-routes.js';

/**
 * Work order types (plan § 2.5): a short list each company keeps — the
 * reference ones are copied in when it contracts the FSM. Small enough to
 * live in one file: mapping, queries and routes.
 */

const FILTERS: FilterFieldMap = {
  name: { field: 'name', kind: 'text' },
  description: { field: 'description', kind: 'text' },
  active: { field: 'active', kind: 'boolean' },
};

const SORTS: Record<string, string> = { name: 'name', active: 'active', createdAt: 'createdAt' };

type Row = WorkOrderType & {
  _count: { workOrders: number };
  checklistTemplate: { id: string; name: string } | null;
};

const INCLUDE = {
  _count: { select: { workOrders: true } },
  checklistTemplate: { select: { id: true, name: true } },
} satisfies Prisma.WorkOrderTypeInclude;

function toDto(row: Row): WorkOrderTypeDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    defaultPriority: row.defaultPriority,
    estimatedMinutes: row.estimatedMinutes,
    slaHours: row.slaHours,
    requiresEquipment: row.requiresEquipment,
    countsAsPreventive: row.countsAsPreventive,
    checklistTemplate: row.checklistTemplate,
    requiresPhoto: row.requiresPhoto,
    requiresSignature: row.requiresSignature,
    workOrderCount: row._count.workOrders,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toData(input: WorkOrderTypeWriteInput) {
  return {
    name: input.name,
    description: orNull(input.description),
    defaultPriority: input.defaultPriority === '' ? null : input.defaultPriority,
    estimatedMinutes: input.estimatedMinutes === '' ? null : Number(input.estimatedMinutes),
    slaHours: input.slaHours === '' ? null : Number(input.slaHours),
    requiresEquipment: input.requiresEquipment,
    countsAsPreventive: input.countsAsPreventive,
    checklistTemplateId: orNull(input.checklistTemplateId),
    requiresPhoto: input.requiresPhoto,
    requiresSignature: input.requiresSignature,
    active: input.active,
  };
}

function translate(error: unknown): unknown {
  if (isPrismaCode(error, RECORD_NOT_FOUND)) {
    return new NotFoundError('Work order type not found');
  }
  if (isPrismaCode(error, UNIQUE_CONSTRAINT_VIOLATION)) {
    return new ConflictError('A work order type with this name already exists');
  }
  if (isPrismaCode(error, FOREIGN_KEY_VIOLATION)) {
    return new ConflictError('This work order type is in use. Deactivate it instead.');
  }

  return error;
}

/** The foreign key would refuse an unknown checklist too, but with the message of a type in use. */
async function checkChecklist({ checklistTemplateId }: WorkOrderTypeWriteInput): Promise<void> {
  if (
    checklistTemplateId &&
    !(await prisma.checklistTemplate.findUnique({ where: { id: checklistTemplateId } }))
  ) {
    throw new BadRequestError('Checklist not found');
  }
}

export const workOrderTypeService: CrudService<WorkOrderTypeWriteInput, WorkOrderTypeDto> = {
  async list(query, raw): Promise<PaginatedResult<WorkOrderTypeDto>> {
    const where: Prisma.WorkOrderTypeWhereInput = {
      AND: [
        query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {},
        buildFiltersWhere(raw, FILTERS) as Prisma.WorkOrderTypeWhereInput,
      ],
    };
    const orderBy = resolveSort(
      query.sortBy,
      query.sortOrder,
      SORTS,
      { name: 'asc' },
      { id: 'asc' },
    ) as Prisma.WorkOrderTypeOrderByWithRelationInput[];
    const [rows, total] = await Promise.all([
      prisma.workOrderType.findMany({ where, orderBy, include: INCLUDE, ...toSkipTake(query) }),
      prisma.workOrderType.count({ where }),
    ]);

    return { items: rows.map(toDto), total, page: query.page, pageSize: query.pageSize };
  },

  async getById(id) {
    const row = await prisma.workOrderType.findUnique({ where: { id }, include: INCLUDE });

    if (!row) {
      throw new NotFoundError('Work order type not found');
    }

    return toDto(row);
  },

  async create(input) {
    await checkChecklist(input);

    try {
      return toDto(
        await prisma.workOrderType.create({
          data: { ...toData(input), companyId: requireCompanyId() },
          include: INCLUDE,
        }),
      );
    } catch (error) {
      throw translate(error);
    }
  },

  async update(id, input) {
    await checkChecklist(input);

    try {
      return toDto(
        await prisma.workOrderType.update({
          where: { id },
          data: toData(input),
          include: INCLUDE,
        }),
      );
    } catch (error) {
      throw translate(error);
    }
  },

  async removeMany(ids) {
    try {
      await withTransaction(async (tx) => {
        for (const id of ids) {
          await tx.workOrderType.delete({ where: { id } });
        }
      });
    } catch (error) {
      throw translate(error);
    }
  },
};

export async function workOrderTypeRoutes(app: FastifyInstance) {
  fsmPlugin(app);

  const manage = requirePermission('FSM', 'work-order-type:manage');

  registerCrudRoutes(app, {
    tag: 'work order types',
    service: workOrderTypeService,
    writeSchema: workOrderTypeWriteSchema,
    guards: {
      // Whoever opens or edits a work order picks its type from this list.
      read: requireAnyOf(
        manage,
        requirePermission('FSM', 'work-order:create'),
        requirePermission('FSM', 'work-order:edit'),
      ),
      create: manage,
      edit: manage,
      delete: manage,
    },
    deletedMessage: (count) =>
      count === 1 ? 'Work order type deleted' : `${count} work order types deleted`,
  });
}
