'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  ListOrdered,
  Plus,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useFieldArray, useFormContext, type Path } from 'react-hook-form';
import {
  CHECKLIST_ITEM_TYPES,
  MAX_CHECKLIST_ITEMS,
  emptyChecklistItem,
  parseChecklistOptions,
  type ChecklistTemplateFormValues,
  type ChecklistTemplateItemInput,
} from '@oliveira/schemas';
import { RecordField, SelectField, TextField, TextareaField } from '@/components/fsm/form-fields';
import { SectionCard } from '@/components/fsm/record-layout';
import { Pill } from '@/components/fsm/status-pill';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formatRange } from '@/lib/fsm-checklist';
import { useLocale, useT } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils';

type Values = ChecklistTemplateFormValues;
type ItemField = keyof ChecklistTemplateItemInput;

const itemPath = (index: number, field: ItemField) => `items.${index}.${field}` as Path<Values>;

/**
 * The items of a checklist, in order. Each is one line — what to check, how it
 * is answered, what it needs — and one at a time opens to be edited, so a long
 * checklist stays readable. A save that fails opens the first item with an error.
 */
export function ChecklistItemsField({ isNew }: { isNew: boolean }) {
  const t = useT();
  const locale = useLocale();
  const form = useFormContext<Values>();
  const { fields, append, insert, move, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });
  const [openIndex, setOpenIndex] = useState<number | null>(isNew ? 0 : null);
  const [handledSubmit, setHandledSubmit] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  const listId = useId();
  const items = form.watch('items');
  const { errors, submitCount } = form.formState;
  const isFull = fields.length >= MAX_CHECKLIST_ITEMS;

  // After an attempt to save, the first item with an error opens — only then, not on
  // every keystroke that fixes a field.
  if (submitCount !== handledSubmit) {
    const index = Array.isArray(errors.items) ? errors.items.findIndex(Boolean) : -1;

    setHandledSubmit(submitCount);

    if (index >= 0) {
      setOpenIndex(index);
    }
  }

  // Its field takes the focus — unless one above the items has an error, and so the focus.
  useEffect(() => {
    if (submitCount === 0 || Object.keys(form.formState.errors).join() !== 'items') {
      return;
    }

    const frame = requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );

    return () => cancelAnimationFrame(frame);
  }, [form, submitCount]);

  function handleAdd() {
    append({ ...emptyChecklistItem });
    setOpenIndex(fields.length);
  }

  function handleMove(from: number, to: number) {
    move(from, to);
    setOpenIndex((open) => (open === from ? to : open === to ? from : open));
  }

  function handleDuplicate(index: number) {
    insert(index + 1, { ...form.getValues(`items.${index}`) });
    setOpenIndex(index + 1);
  }

  function handleRemove(index: number) {
    remove(index);
    setOpenIndex((open) =>
      open === null || open === index ? null : open > index ? open - 1 : open,
    );
  }

  /** "Measurement · 2 to 4 bar", "One of a list · 3" — how the item is answered. */
  function answerOf(item: ChecklistTemplateItemInput) {
    const range =
      item.type === 'NUMBER' && !errors.items
        ? (formatRange(
            { min: item.min || null, max: item.max || null, unit: item.unit || null },
            t,
            locale,
          ) ?? item.unit)
        : item.type === 'CHOICE'
          ? parseChecklistOptions(item.options).join(' / ')
          : '';

    return [t(`fsmProof.checklists.types.${item.type}`), range].filter(Boolean).join(' · ');
  }

  const iconButton = (
    key: 'moveUp' | 'moveDown' | 'duplicate' | 'remove',
    Icon: LucideIcon,
    index: number,
    isDisabled: boolean,
    onClick: () => void,
  ) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={isDisabled}
      aria-label={t(`fsmProof.checklists.form.${key}`, { number: index + 1 })}
      onClick={onClick}
      data-testid={`checklist-item-${index}-${key}`}
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  const addButton = (testId: string) => (
    <Button
      type="button"
      variant="create"
      size="sm"
      disabled={isFull}
      onClick={handleAdd}
      data-testid={testId}
    >
      <Plus aria-hidden="true" />
      {t('fsmProof.checklists.form.addItem')}
    </Button>
  );

  return (
    <SectionCard
      icon={ListOrdered}
      title={t('fsmProof.checklists.form.items')}
      description={t('fsmProof.checklists.form.itemsBody')}
      // A long list: adding must not need a scroll to its end.
      {...(fields.length > 5 ? { action: addButton('checklist-item-add-top') } : {})}
      testId="checklist-form-items"
    >
      <ol ref={listRef} className="col-span-12 m-0 flex list-none flex-col gap-2 p-0">
        {fields.map((row, index) => {
          const item = items[index] ?? emptyChecklistItem;
          const isOpen = openIndex === index;
          const hasError = Boolean(errors.items?.[index]);
          const panelId = `${listId}-${index}`;

          return (
            <li
              key={row.id}
              className={cn(
                'min-w-0 rounded-[10px] border border-border bg-surface',
                isOpen && 'border-border-strong shadow-fsm-card',
                hasError && 'border-destructive',
              )}
              data-testid={`checklist-item-${index}`}
            >
              <div className="flex items-center gap-1 pr-2 max-md:flex-wrap max-md:justify-end">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-[10px] px-3.5 py-2 text-left outline-none hover:bg-surface-hover focus-visible:ring-focus max-md:basis-full"
                  data-testid={`checklist-item-${index}-toggle`}
                >
                  <span className="w-5 shrink-0 text-right text-[13px] font-semibold text-text-3 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-x-4 lg:flex-row lg:items-center">
                    <span
                      className={cn(
                        'min-w-0 flex-1 text-sm font-semibold break-words lg:truncate',
                        !item.label && 'font-normal text-text-3',
                      )}
                    >
                      {item.label || t('fsmUi.checklist.untitled')}
                    </span>
                    <span className="truncate text-[12.5px] text-text-3 lg:w-72">
                      {answerOf(item)}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 empty:hidden max-lg:mt-1.5 lg:w-44 lg:empty:flex">
                      {item.required ? (
                        <Pill tone="cancelled">{t('fsmProof.checklist.required')}</Pill>
                      ) : null}
                      {item.requiresPhoto || item.type === 'PHOTO' ? (
                        <Pill tone="cancelled">{t('fsmUi.checklist.photo')}</Pill>
                      ) : null}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'size-4 shrink-0 text-text-3 transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {iconButton('moveUp', ArrowUp, index, index === 0, () =>
                  handleMove(index, index - 1),
                )}
                {iconButton('moveDown', ArrowDown, index, index === fields.length - 1, () =>
                  handleMove(index, index + 1),
                )}
                {iconButton('duplicate', Copy, index, isFull, () => handleDuplicate(index))}
                {iconButton('remove', Trash2, index, fields.length === 1, () =>
                  handleRemove(index),
                )}
              </div>
              {isOpen ? (
                <div id={panelId} className="border-t border-border px-4 pt-4 pb-5">
                  <ChecklistItemEditor index={index} type={item.type} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="col-span-12">{addButton('checklist-item-add')}</div>
    </SectionCard>
  );
}

function ChecklistItemEditor({
  index,
  type,
}: {
  index: number;
  type: ChecklistTemplateItemInput['type'];
}) {
  const t = useT();
  const form = useFormContext<Values>();
  const label = (field: 'label' | 'help' | 'options' | 'unit' | 'min' | 'max' | 'type') =>
    t(`fsmProof.checklists.form.${field}`);
  const testId = (field: ItemField) => `checklist-item-${index}-${field}`;

  return (
    <div className="grid grid-cols-12 gap-x-5 gap-y-[18px]">
      <TextField<Values>
        name={itemPath(index, 'label')}
        label={label('label')}
        required
        span="col-span-12 md:col-span-8"
        testId={testId('label')}
      />
      <SelectField<Values>
        name={itemPath(index, 'type')}
        label={label('type')}
        options={CHECKLIST_ITEM_TYPES.map((value) => ({
          value,
          label: t(`fsmProof.checklists.types.${value}`),
        }))}
        span="col-span-12 md:col-span-4"
        testId={testId('type')}
      />
      <TextField<Values>
        name={itemPath(index, 'help')}
        label={label('help')}
        placeholder={t('fsmProof.checklists.form.helpPlaceholder')}
        span="col-span-12"
        testId={testId('help')}
      />
      {type === 'CHOICE' ? (
        <TextareaField<Values>
          name={itemPath(index, 'options')}
          label={label('options')}
          required
          span="col-span-12"
          testId={testId('options')}
        />
      ) : null}
      {type === 'NUMBER' ? (
        <>
          <TextField<Values>
            name={itemPath(index, 'unit')}
            label={label('unit')}
            placeholder={t('fsmProof.checklists.form.unitPlaceholder')}
            span="col-span-12 sm:col-span-4"
            testId={testId('unit')}
          />
          {(['min', 'max'] as const).map((name) => (
            <RecordField<Values>
              key={name}
              name={itemPath(index, name)}
              label={label(name)}
              span="col-span-6 sm:col-span-4"
              testId={testId(name)}
            >
              {(field) => (
                <Input
                  {...field}
                  value={String(field.value ?? '')}
                  inputMode="decimal"
                  autoComplete="off"
                  className="tabular-nums"
                  onChange={(event) => field.onChange(event.target.value.replace(',', '.'))}
                  data-testid={testId(name)}
                />
              )}
            </RecordField>
          ))}
        </>
      ) : null}
      <div className="col-span-12 flex flex-wrap gap-x-6 gap-y-2">
        {(['required', 'requiresPhoto'] as const)
          // A photo item is the photo itself.
          .filter((name) => name === 'required' || type !== 'PHOTO')
          .map((name) => (
            <FormField
              key={name}
              control={form.control}
              name={itemPath(index, name)}
              render={({ field }) => (
                <FormItem>
                  <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm">
                    <FormControl>
                      <Checkbox
                        checked={field.value === true}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                        data-testid={testId(name)}
                      />
                    </FormControl>
                    {t(`fsmProof.checklists.form.${name}`)}
                  </label>
                </FormItem>
              )}
            />
          ))}
      </div>
    </div>
  );
}
