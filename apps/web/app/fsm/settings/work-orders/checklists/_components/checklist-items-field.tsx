'use client';

import { ArrowDown, ArrowUp, Copy, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import {
  CHECKLIST_ITEM_TYPES,
  MAX_CHECKLIST_ITEMS,
  emptyChecklistItem,
  type ChecklistTemplateFormValues,
} from '@oliveira/schemas';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Combobox } from '@/components/ui/combobox';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useT } from '@/lib/i18n/provider';

/** The items of a checklist, in order: what to check, how it is answered and what it needs. */
export function ChecklistItemsField({ disabled }: { disabled: boolean }) {
  const t = useT();
  const form = useFormContext<ChecklistTemplateFormValues>();
  const { fields, append, insert, move, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });
  const items = form.watch('items');
  const isFull = fields.length >= MAX_CHECKLIST_ITEMS;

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

  const textField = (
    index: number,
    name: 'label' | 'help' | 'unit' | 'min' | 'max',
    options: { className?: string; placeholder?: string; isNumeric?: boolean } = {},
  ) => (
    <FormField
      control={form.control}
      name={`items.${index}.${name}`}
      render={({ field }) => (
        <FormItem className={options.className} required={name === 'label'}>
          <FormLabel>{t(`fsmProof.checklists.form.${name}`)}</FormLabel>
          <FormControl>
            <Input
              {...field}
              disabled={disabled}
              autoComplete="off"
              placeholder={disabled ? undefined : options.placeholder}
              {...(options.isNumeric
                ? {
                    inputMode: 'decimal' as const,
                    className: 'tabular-nums',
                    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                      field.onChange(event.target.value.replace(',', '.')),
                  }
                : {})}
              data-testid={`checklist-item-${index}-${name}`}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const checkbox = (index: number, name: 'required' | 'requiresPhoto') => (
    <FormField
      control={form.control}
      name={`items.${index}.${name}`}
      render={({ field }) => (
        <FormItem>
          <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={field.value}
              disabled={disabled}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              data-testid={`checklist-item-${index}-${name}`}
            />
            {t(`fsmProof.checklists.form.${name}`)}
          </label>
        </FormItem>
      )}
    />
  );

  return (
    <div className="grid gap-4">
      {fields.map((row, index) => {
        const type = items[index]?.type ?? 'CONDITION';

        return (
          <fieldset
            key={row.id}
            className="grid min-w-0 gap-4 rounded-lg border border-border bg-surface p-5 max-sm:p-4"
            data-testid={`checklist-item-${index}`}
          >
            <legend className="sr-only">
              {t('fsmProof.checklists.form.item', { number: index + 1 })}
            </legend>
            <div className="flex items-center gap-1">
              <span aria-hidden="true" className="mr-auto text-sm font-semibold">
                {t('fsmProof.checklists.form.item', { number: index + 1 })}
              </span>
              {disabled ? null : (
                <>
                  {iconButton('moveUp', ArrowUp, index, index === 0, () => move(index, index - 1))}
                  {iconButton('moveDown', ArrowDown, index, index === fields.length - 1, () =>
                    move(index, index + 1),
                  )}
                  {iconButton('duplicate', Copy, index, isFull, () =>
                    insert(index + 1, { ...form.getValues(`items.${index}`) }),
                  )}
                  {iconButton('remove', Trash2, index, fields.length === 1, () => remove(index))}
                </>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
              {textField(index, 'label')}
              <FormField
                control={form.control}
                name={`items.${index}.type`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fsmProof.checklists.form.type')}</FormLabel>
                    <FormControl>
                      <Combobox
                        options={CHECKLIST_ITEM_TYPES.map((value) => ({
                          value,
                          label: t(`fsmProof.checklists.types.${value}`),
                        }))}
                        value={field.value}
                        onChange={field.onChange}
                        disabled={disabled}
                        data-testid={`checklist-item-${index}-type`}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {textField(index, 'help', {
                className: 'sm:col-span-2',
                placeholder: t('fsmProof.checklists.form.helpPlaceholder'),
              })}
              {type === 'CHOICE' ? (
                <FormField
                  control={form.control}
                  name={`items.${index}.options`}
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2" required>
                      <FormLabel>{t('fsmProof.checklists.form.options')}</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={3}
                          disabled={disabled}
                          data-testid={`checklist-item-${index}-options`}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
            </div>
            {type === 'NUMBER' ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {textField(index, 'unit', {
                  placeholder: t('fsmProof.checklists.form.unitPlaceholder'),
                })}
                {textField(index, 'min', { isNumeric: true })}
                {textField(index, 'max', { isNumeric: true })}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {checkbox(index, 'required')}
              {type === 'PHOTO' ? null : checkbox(index, 'requiresPhoto')}
            </div>
          </fieldset>
        );
      })}
      {disabled ? null : (
        <div>
          <Button
            type="button"
            variant="create"
            size="sm"
            disabled={isFull}
            onClick={() => append({ ...emptyChecklistItem })}
            data-testid="checklist-item-add"
          >
            <Plus aria-hidden="true" />
            {t('fsmProof.checklists.form.addItem')}
          </Button>
        </div>
      )}
    </div>
  );
}
