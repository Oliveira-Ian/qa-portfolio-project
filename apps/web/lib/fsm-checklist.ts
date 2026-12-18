import type { ChecklistQuestion, WorkOrderChecklistItemDto } from '@oliveira/schemas';
import type { Translator } from '@/lib/i18n/translate';

/** How the checklist reads, on the screen and on the service report. */

const toNumber = (value: string, locale: string) =>
  Number(value).toLocaleString(locale, { maximumFractionDigits: 3 });

/** "3,5 bar", "Not OK", the chosen option or the text — `null` without an answer. */
export function formatAnswer(
  item: Pick<WorkOrderChecklistItemDto, 'type' | 'value' | 'unit'>,
  t: Translator,
  locale: string,
): string | null {
  if (item.value === null) {
    return null;
  }

  switch (item.type) {
    case 'CONDITION':
    case 'YES_NO':
      return t(`fsmProof.checklist.values.${item.value as 'OK' | 'NOT_OK' | 'NA' | 'YES' | 'NO'}`);
    case 'NUMBER':
      return [toNumber(item.value, locale), item.unit].filter(Boolean).join(' ');
    default:
      return item.value;
  }
}

/** "2 to 4 bar", "at least 2 bar" — `null` when the template expects nothing. */
export function formatRange(
  { min, max, unit }: Pick<ChecklistQuestion, 'min' | 'max' | 'unit'>,
  t: Translator,
  locale: string,
): string | null {
  const range =
    min !== null && max !== null
      ? t('fsmProof.checklist.between', { min: toNumber(min, locale), max: toNumber(max, locale) })
      : min !== null
        ? t('fsmProof.checklist.atLeast', { min: toNumber(min, locale) })
        : max !== null
          ? t('fsmProof.checklist.atMost', { max: toNumber(max, locale) })
          : null;

  return range && [range, unit].filter(Boolean).join(' ');
}
