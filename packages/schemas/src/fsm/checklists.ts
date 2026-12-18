import { z } from 'zod';
import { maxLengthMessage } from '../messages.js';

/**
 * Checklists (docs/especificacoes/fsm-v1.md, "Proof of service"): a company
 * writes templates; a work order gets a copy of its type's template, so a later
 * change to the template never rewrites what a technician answered. What counts
 * as answered, out of range or ready to complete is decided here, once, for the
 * API and the screens.
 */

export const CHECKLIST_ITEM_TYPES = [
  'CONDITION',
  'YES_NO',
  'NUMBER',
  'CHOICE',
  'TEXT',
  'PHOTO',
] as const;
export const checklistItemTypeSchema = z.enum(CHECKLIST_ITEM_TYPES);
export type ChecklistItemType = z.infer<typeof checklistItemTypeSchema>;

export const CONDITION_VALUES = ['OK', 'NOT_OK', 'NA'] as const;
export const YES_NO_VALUES = ['YES', 'NO'] as const;

export const MAX_CHECKLIST_ITEMS = 80;

const text = (max: number) => z.string().trim().max(max, maxLengthMessage(max));
const DECIMAL = /^-?\d{1,9}(\.\d{1,3})?$/;
const decimal = text(14).refine((value) => value === '' || DECIMAL.test(value), 'Invalid number');

/** The choices of a CHOICE item: one per line, blanks and repeats dropped. */
export function parseChecklistOptions(value: string): string[] {
  return [
    ...new Set(
      value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];
}

/** One item as a form holds it: optional text and numbers are `''`, options one per line. */
export const checklistTemplateItemWriteSchema = z
  .object({
    type: checklistItemTypeSchema,
    label: z.string().trim().min(1, 'Write the item').max(200, maxLengthMessage(200)),
    /** What to look at, how to measure — shown under the item. */
    help: text(500),
    required: z.boolean(),
    /** Besides the answer, at least one photo. A PHOTO item always needs it. */
    requiresPhoto: z.boolean(),
    options: text(1000),
    unit: text(20),
    min: decimal,
    max: decimal,
  })
  .superRefine((item, ctx) => {
    if (item.type === 'CHOICE' && parseChecklistOptions(item.options).length < 2) {
      ctx.addIssue({
        code: 'custom',
        message: 'Write at least two options, one per line',
        path: ['options'],
      });
    }
    if (item.type === 'NUMBER' && item.min && item.max && Number(item.max) < Number(item.min)) {
      ctx.addIssue({
        code: 'custom',
        message: 'The maximum cannot be below the minimum',
        path: ['max'],
      });
    }
  });

export const checklistTemplateWriteSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, maxLengthMessage(120)),
  description: text(300),
  active: z.boolean(),
  items: z
    .array(checklistTemplateItemWriteSchema)
    .min(1, 'Add at least one item')
    .max(MAX_CHECKLIST_ITEMS, 'Too many items'),
});

export type ChecklistTemplateItemInput = z.infer<typeof checklistTemplateItemWriteSchema>;
export type ChecklistTemplateWriteInput = z.infer<typeof checklistTemplateWriteSchema>;
export type ChecklistTemplateFormValues = ChecklistTemplateWriteInput;

export const emptyChecklistItem: ChecklistTemplateItemInput = {
  type: 'CONDITION',
  label: '',
  help: '',
  required: true,
  requiresPhoto: false,
  options: '',
  unit: '',
  min: '',
  max: '',
};

export const emptyChecklistTemplateFormValues: ChecklistTemplateFormValues = {
  name: '',
  description: '',
  active: true,
  items: [emptyChecklistItem],
};

/** What an item asks — the same on the template and on the work order's copy. */
export interface ChecklistQuestion {
  type: ChecklistItemType;
  label: string;
  help: string | null;
  required: boolean;
  requiresPhoto: boolean;
  options: string[];
  unit: string | null;
  min: string | null;
  max: string | null;
}

export interface ChecklistTemplateDto {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  items: ChecklistQuestion[];
  itemCount: number;
  /** The work order types that bring this checklist. */
  types: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

export function checklistTemplateToFormValues(
  template: ChecklistTemplateDto,
): ChecklistTemplateFormValues {
  return {
    name: template.name,
    description: template.description ?? '',
    active: template.active,
    items: template.items.map((item) => ({
      type: item.type,
      label: item.label,
      help: item.help ?? '',
      required: item.required,
      requiresPhoto: item.requiresPhoto,
      options: item.options.join('\n'),
      unit: item.unit ?? '',
      min: item.min ?? '',
      max: item.max ?? '',
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* On a work order                                                             */
/* -------------------------------------------------------------------------- */

export interface WorkOrderChecklistItemDto extends ChecklistQuestion {
  id: string;
  /** `OK`, `YES`, a number, one of the options, or text — by type; `null` until answered. */
  value: string | null;
  note: string | null;
  answeredBy: string | null;
  answeredAt: string | null;
}

/** The template of a work order's checklist; `''` removes it. */
export const workOrderChecklistSchema = z.object({ templateId: z.string().trim() });

/** An answer; `''` clears it. Whether it fits the item is `checklistAnswerError`. */
export const checklistAnswerSchema = z.object({ value: text(2000), note: text(1000) });
export type ChecklistAnswerInput = z.infer<typeof checklistAnswerSchema>;

/** Why `value` cannot answer `item`, or `null` when it can. */
export function checklistAnswerError(
  item: Pick<ChecklistQuestion, 'type' | 'options'>,
  value: string,
): string | null {
  if (value === '') {
    return null;
  }

  const fits = {
    CONDITION: () => (CONDITION_VALUES as readonly string[]).includes(value),
    YES_NO: () => (YES_NO_VALUES as readonly string[]).includes(value),
    NUMBER: () => DECIMAL.test(value),
    CHOICE: () => item.options.includes(value),
    TEXT: () => true,
    // Answered by its photos, never by a value.
    PHOTO: () => false,
  }[item.type]();

  return fits ? null : item.type === 'NUMBER' ? 'Invalid number' : 'Invalid answer';
}

/** A measurement outside the range the template expects. */
export function isOutOfRange(
  item: Pick<WorkOrderChecklistItemDto, 'type' | 'value' | 'min' | 'max'>,
): boolean {
  if (item.type !== 'NUMBER' || item.value === null) {
    return false;
  }

  const value = Number(item.value);

  return (
    (item.min !== null && value < Number(item.min)) ||
    (item.max !== null && value > Number(item.max))
  );
}

/** Something the customer and the manager should look at: not OK, or out of range. */
export function isNonConforming(
  item: Pick<WorkOrderChecklistItemDto, 'type' | 'value' | 'min' | 'max'>,
): boolean {
  return (item.type === 'CONDITION' && item.value === 'NOT_OK') || isOutOfRange(item);
}

/** Whether the item still lacks its answer, given how many photos it has. */
export function isMissingAnswer(
  item: Pick<WorkOrderChecklistItemDto, 'type' | 'value'>,
  photoCount: number,
): boolean {
  return item.type === 'PHOTO' ? photoCount === 0 : item.value === null;
}

/** Whether the item has its answer but not the photo it asks for. "Not applicable" needs none. */
export function isMissingPhoto(
  item: Pick<WorkOrderChecklistItemDto, 'type' | 'value' | 'requiresPhoto'>,
  photoCount: number,
): boolean {
  return (
    item.type !== 'PHOTO' &&
    item.requiresPhoto &&
    item.value !== null &&
    item.value !== 'NA' &&
    photoCount === 0
  );
}

/** What completing a work order is checked against. */
export interface CompletionState {
  rules: { requiresPhoto: boolean; requiresSignature: boolean };
  checklist: Pick<
    WorkOrderChecklistItemDto,
    'id' | 'type' | 'value' | 'required' | 'requiresPhoto'
  >[];
  photos: { checklistItemId: string | null }[];
  hasSignature: boolean;
}

export const COMPLETION_BLOCKERS = ['ANSWERS', 'ITEM_PHOTOS', 'PHOTO', 'SIGNATURE'] as const;
export type CompletionBlocker = (typeof COMPLETION_BLOCKERS)[number];

export const completionBlockerMessages: Record<CompletionBlocker, string> = {
  ANSWERS: 'Answer the required checklist items before completing',
  ITEM_PHOTOS: 'Attach the photos the checklist asks for before completing',
  PHOTO: 'Attach at least one photo before completing',
  SIGNATURE: "Collect the customer's signature before completing",
};

/** What is still missing to complete the work order, in the order to do it; empty when ready. */
export function completionBlockers(state: CompletionState): CompletionBlocker[] {
  const photosOf = (itemId: string) =>
    state.photos.filter((photo) => photo.checklistItemId === itemId).length;
  const blockers: CompletionBlocker[] = [];

  if (state.checklist.some((item) => item.required && isMissingAnswer(item, photosOf(item.id)))) {
    blockers.push('ANSWERS');
  }
  if (state.checklist.some((item) => isMissingPhoto(item, photosOf(item.id)))) {
    blockers.push('ITEM_PHOTOS');
  }
  if (state.rules.requiresPhoto && state.photos.length === 0) {
    blockers.push('PHOTO');
  }
  if (state.rules.requiresSignature && !state.hasSignature) {
    blockers.push('SIGNATURE');
  }

  return blockers;
}

/** How far the checklist is: answered items of the total, and how many need attention. */
export function checklistProgress(
  items: Pick<WorkOrderChecklistItemDto, 'id' | 'type' | 'value' | 'min' | 'max'>[],
  photos: { checklistItemId: string | null }[],
): { answered: number; total: number; nonConforming: number } {
  return {
    answered: items.filter(
      (item) =>
        !isMissingAnswer(item, photos.filter((photo) => photo.checklistItemId === item.id).length),
    ).length,
    total: items.length,
    nonConforming: items.filter(isNonConforming).length,
  };
}
