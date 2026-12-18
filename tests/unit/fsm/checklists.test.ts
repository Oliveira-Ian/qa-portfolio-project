import { describe, expect, it } from 'vitest';
import {
  checklistAnswerError,
  checklistProgress,
  checklistTemplateItemWriteSchema,
  checklistTemplateToFormValues,
  checklistTemplateWriteSchema,
  completionBlockers,
  emptyChecklistItem,
  isMissingAnswer,
  isMissingPhoto,
  isNonConforming,
  isOutOfRange,
  parseChecklistOptions,
  type CompletionState,
} from '@oliveira/schemas';

const messagesOf = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('writing a checklist', () => {
  it('reads one option per line, without blanks and repeats', () => {
    expect(parseChecklistOptions(' Good \n\nWorn\nGood\n')).toEqual(['Good', 'Worn']);
  });

  it('a choice needs two different options', () => {
    const item = { ...emptyChecklistItem, label: 'Belt', type: 'CHOICE' as const };

    expect(
      messagesOf(checklistTemplateItemWriteSchema.safeParse({ ...item, options: 'A\nA' })),
    ).toEqual(['Write at least two options, one per line']);
    expect(checklistTemplateItemWriteSchema.safeParse({ ...item, options: 'A\nB' }).success).toBe(
      true,
    );
  });

  it('a range cannot be upside down, and may have one end only', () => {
    const item = { ...emptyChecklistItem, label: 'Pressure', type: 'NUMBER' as const };
    const parse = (min: string, max: string) =>
      checklistTemplateItemWriteSchema.safeParse({ ...item, min, max });

    expect(messagesOf(parse('10', '9.5'))).toEqual(['The maximum cannot be below the minimum']);
    expect(parse('-5', '-5').success).toBe(true);
    expect(parse('', '12').success).toBe(true);
    expect(messagesOf(parse('1,5', ''))).toEqual(['Invalid number']);
  });

  it('needs a name and at least one item', () => {
    expect(
      messagesOf(
        checklistTemplateWriteSchema.safeParse({
          name: ' ',
          description: '',
          active: true,
          items: [],
        }),
      ),
    ).toEqual(['Name is required', 'Add at least one item']);
  });

  it('a saved checklist goes back to the form as it was written', () => {
    const items = [
      { ...emptyChecklistItem, label: 'Pressure', type: 'NUMBER' as const, unit: 'bar', min: '2' },
      { ...emptyChecklistItem, label: 'Belt', type: 'CHOICE' as const, options: 'Good\nWorn' },
    ];

    expect(
      checklistTemplateToFormValues({
        id: '1',
        name: 'Preventive',
        description: null,
        active: true,
        itemCount: 2,
        types: [],
        createdAt: '',
        updatedAt: '',
        items: [
          { ...items[0]!, help: null, options: [], max: null },
          { ...items[1]!, help: null, options: ['Good', 'Worn'], unit: null, min: null, max: null },
        ],
      }).items,
    ).toEqual(items);
  });
});

describe('answering an item', () => {
  it.each([
    ['CONDITION', 'NA', null],
    ['CONDITION', 'YES', 'Invalid answer'],
    ['YES_NO', 'NO', null],
    ['YES_NO', 'OK', 'Invalid answer'],
    ['NUMBER', '-3.25', null],
    ['NUMBER', '3,25', 'Invalid number'],
    ['CHOICE', 'Worn', null],
    ['CHOICE', 'Broken', 'Invalid answer'],
    ['TEXT', 'Anything', null],
    ['PHOTO', 'a photo', 'Invalid answer'],
  ] as const)('%s with "%s"', (type, value, expected) => {
    expect(checklistAnswerError({ type, options: ['Good', 'Worn'] }, value)).toBe(expected);
  });

  it('any answer can be cleared', () => {
    expect(checklistAnswerError({ type: 'NUMBER', options: [] }, '')).toBeNull();
  });
});

describe('what needs attention', () => {
  const measure = (value: string | null, min: string | null, max: string | null) => ({
    type: 'NUMBER' as const,
    value,
    min,
    max,
  });

  it.each([
    [measure('2', '2', '4'), false],
    [measure('4', '2', '4'), false],
    [measure('1.999', '2', '4'), true],
    [measure('4.001', '2', '4'), true],
    [measure('10', '9', null), false],
    [measure(null, '2', '4'), false],
    [measure('99', null, null), false],
  ])('%o out of range: %s', (item, expected) => {
    expect(isOutOfRange(item)).toBe(expected);
    expect(isNonConforming(item)).toBe(expected);
  });

  it('"not OK" does, "no" does not — a no may be the good answer', () => {
    const rest = { min: null, max: null };

    expect(isNonConforming({ type: 'CONDITION', value: 'NOT_OK', ...rest })).toBe(true);
    expect(isNonConforming({ type: 'CONDITION', value: 'NA', ...rest })).toBe(false);
    expect(isNonConforming({ type: 'YES_NO', value: 'NO', ...rest })).toBe(false);
  });
});

describe('photos an item asks for', () => {
  it('a photo item is answered by its photos', () => {
    expect(isMissingAnswer({ type: 'PHOTO', value: null }, 0)).toBe(true);
    expect(isMissingAnswer({ type: 'PHOTO', value: null }, 1)).toBe(false);
  });

  it('an answered item still needs its photo, unless it does not apply', () => {
    const item = { type: 'CONDITION' as const, requiresPhoto: true };

    expect(isMissingPhoto({ ...item, value: 'OK' }, 0)).toBe(true);
    expect(isMissingPhoto({ ...item, value: 'OK' }, 1)).toBe(false);
    expect(isMissingPhoto({ ...item, value: 'NA' }, 0)).toBe(false);
    expect(isMissingPhoto({ ...item, value: null }, 0)).toBe(false);
  });
});

describe('completing a work order', () => {
  const ready: CompletionState = {
    rules: { requiresPhoto: false, requiresSignature: false },
    checklist: [],
    photos: [],
    hasSignature: false,
  };
  const item = (id: string, value: string | null, over = {}) => ({
    id,
    type: 'CONDITION' as const,
    value,
    required: true,
    requiresPhoto: false,
    ...over,
  });

  it('without a checklist or rules, nothing is missing', () => {
    expect(completionBlockers(ready)).toEqual([]);
  });

  it('a required item must be answered; an optional one may stay empty', () => {
    expect(completionBlockers({ ...ready, checklist: [item('a', null)] })).toEqual(['ANSWERS']);
    expect(
      completionBlockers({ ...ready, checklist: [item('a', null, { required: false })] }),
    ).toEqual([]);
  });

  it("a photo counts for its own item only, and for the type's rule wherever it is", () => {
    const state = {
      ...ready,
      rules: { requiresPhoto: true, requiresSignature: false },
      checklist: [item('a', 'OK', { requiresPhoto: true })],
    };

    expect(completionBlockers({ ...state, photos: [{ checklistItemId: 'b' }] })).toEqual([
      'ITEM_PHOTOS',
    ]);
    expect(completionBlockers({ ...state, photos: [{ checklistItemId: 'a' }] })).toEqual([]);
  });

  it('lists everything missing, in the order to do it', () => {
    expect(
      completionBlockers({
        rules: { requiresPhoto: true, requiresSignature: true },
        checklist: [item('a', null), item('b', 'OK', { requiresPhoto: true })],
        photos: [],
        hasSignature: false,
      }),
    ).toEqual(['ANSWERS', 'ITEM_PHOTOS', 'PHOTO', 'SIGNATURE']);
  });

  it('a recorded reason for not signing counts as the signature', () => {
    const state = { ...ready, rules: { requiresPhoto: false, requiresSignature: true } };

    expect(completionBlockers(state)).toEqual(['SIGNATURE']);
    expect(completionBlockers({ ...state, hasSignature: true })).toEqual([]);
  });

  it('counts the progress of the checklist', () => {
    const rest = { min: null, max: null };

    expect(
      checklistProgress(
        [
          { ...item('a', 'OK'), ...rest },
          { ...item('b', 'NOT_OK'), ...rest },
          { ...item('c', null), ...rest },
          { ...item('d', null), type: 'PHOTO', ...rest },
        ],
        [{ checklistItemId: 'd' }, { checklistItemId: null }],
      ),
    ).toEqual({ answered: 3, total: 4, nonConforming: 1 });
  });
});
