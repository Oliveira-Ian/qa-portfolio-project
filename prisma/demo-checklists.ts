import type { PrismaClient } from '../apps/api/src/generated/prisma/client.js';
import { id } from './demo-values.js';

/**
 * The demo company's checklists, linked to its work order types, and the copies
 * its own work orders carry: answered on the finished ones, half done on those
 * under way, blank on those still ahead. Safe to run again — it only fills in
 * what is missing — and no files: photos and signatures are for whoever tries it.
 */
type ItemType = 'CONDITION' | 'YES_NO' | 'NUMBER' | 'CHOICE' | 'TEXT' | 'PHOTO';

interface DemoItem {
  type: ItemType;
  label: string;
  help?: string;
  required?: boolean;
  requiresPhoto?: boolean;
  options?: string[];
  unit?: string;
  min?: string;
  max?: string;
  /** What the finished work orders answered. */
  answer?: string;
  note?: string;
}

const CHECKLISTS: { name: string; description: string; type: string; items: DemoItem[] }[] = [
  {
    name: 'Air conditioning preventive',
    description: 'Monthly maintenance of split, VRF and rooftop units.',
    type: 'Preventive maintenance',
    items: [
      { type: 'CONDITION', label: 'Air filters clean', answer: 'OK' },
      { type: 'CONDITION', label: 'Evaporator and condenser coils clean', answer: 'OK' },
      { type: 'CONDITION', label: 'Condensate drain flowing', answer: 'OK' },
      {
        type: 'NUMBER',
        label: 'Suction pressure',
        help: 'After 15 minutes running.',
        unit: 'bar',
        min: '7',
        max: '9.5',
        answer: '8.2',
      },
      {
        type: 'NUMBER',
        label: 'Compressor current',
        unit: 'A',
        max: '14',
        answer: '15.1',
        note: 'Slightly high; check again next month.',
      },
      {
        type: 'CHOICE',
        label: 'Noise and vibration',
        options: ['None', 'Slight', 'Strong'],
        answer: 'Slight',
      },
      { type: 'YES_NO', label: 'Area left clean', answer: 'YES' },
      { type: 'PHOTO', label: 'Unit after the service', required: false },
    ],
  },
  {
    name: 'Failure diagnosis',
    description: 'What was found, what was done and how it was left.',
    type: 'Corrective maintenance',
    items: [
      { type: 'YES_NO', label: 'Safe to work (power locked out)', answer: 'YES' },
      {
        type: 'CHOICE',
        label: 'Cause of the failure',
        options: ['Electrical', 'Mechanical', 'Refrigerant leak', 'Misuse', 'Other'],
        answer: 'Electrical',
      },
      {
        type: 'TEXT',
        label: 'What was found',
        answer: 'Worn component, replaced on the spot.',
      },
      { type: 'CONDITION', label: 'Running normally after the repair', answer: 'OK' },
    ],
  },
];

const MISSING_SIGNATURE = 'The contact had left; the front desk was told.';

export async function seedChecklists(prisma: PrismaClient, companyId: string): Promise<number> {
  let created = 0;

  for (const [index, { name, description, type: typeName, items }] of CHECKLISTS.entries()) {
    const templateId = id(13, index + 1);
    const type = await prisma.workOrderType.findFirst({ where: { companyId, name: typeName } });
    const questions = items.map((item, position) => ({
      companyId,
      position,
      type: item.type,
      label: item.label,
      help: item.help ?? null,
      required: item.required ?? true,
      requiresPhoto: item.type === 'PHOTO' || (item.requiresPhoto ?? false),
      options: item.options ?? [],
      unit: item.unit ?? null,
      min: item.min ?? null,
      max: item.max ?? null,
    }));

    if ((await prisma.checklistTemplate.count({ where: { id: templateId } })) === 0) {
      await prisma.checklistTemplate.create({
        data: { id: templateId, companyId, name, description },
      });
      await prisma.checklistTemplateItem.createMany({
        data: questions.map((question) => ({ ...question, templateId })),
      });
      created += 1;
    }

    if (!type) {
      continue;
    }
    if (!type.checklistTemplateId) {
      await prisma.workOrderType.update({
        where: { id: type.id },
        data: { checklistTemplateId: templateId, requiresSignature: true },
      });
    }

    // The demo's own work orders only (`id(10, …)`): one a visitor opened is theirs.
    const workOrders = await prisma.workOrder.findMany({
      where: {
        companyId,
        typeId: type.id,
        checklistName: null,
        id: { gte: id(10, 1), lte: id(10, 0xffff) },
      },
      include: { assignee: { include: { account: { select: { id: true, name: true } } } } },
    });

    for (const workOrder of workOrders) {
      const isDone = workOrder.status === 'COMPLETED';
      const isUnderWay = workOrder.status === 'IN_PROGRESS' || workOrder.status === 'ON_HOLD';
      const answeredCount = isDone ? items.length : isUnderWay ? Math.floor(items.length / 2) : 0;
      const technician = workOrder.assignee?.account;

      await prisma.workOrder.update({
        where: { id: workOrder.id },
        data: { checklistName: name },
      });
      await prisma.workOrderChecklistItem.createMany({
        data: questions.map((question, position) => {
          const { answer, note } = items[position]!;
          const isAnswered = answer !== undefined && position < answeredCount;

          return {
            ...question,
            workOrderId: workOrder.id,
            value: isAnswered ? answer : null,
            note: isAnswered ? (note ?? null) : null,
            answeredById: isAnswered ? (technician?.id ?? null) : null,
            answeredByName: isAnswered ? (technician?.name ?? null) : null,
            answeredAt: isAnswered ? (workOrder.completedAt ?? workOrder.startedAt) : null,
          };
        }),
      });

      if (isDone && technician && workOrder.completedAt) {
        await prisma.workOrderSignature.createMany({
          data: {
            companyId,
            workOrderId: workOrder.id,
            missingReason: MISSING_SIGNATURE,
            signedAt: workOrder.completedAt,
            collectedById: technician.id,
            collectedByName: technician.name,
          },
          skipDuplicates: true,
        });
      }
    }
  }

  return created;
}
