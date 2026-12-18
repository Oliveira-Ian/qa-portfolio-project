'use client';

import {
  useFormContext,
  type ControllerRenderProps,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { MaskedInput } from '@/components/ui/masked-input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useT } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils';

/*
 * The Oliveira FSM's form fields (HANDOFF-FSM § 5.2): one field of a
 * `SectionCard`'s 12-column grid, wired to the form around it. Every create
 * and edit form is made of these, so a label, a help tip or an error looks
 * the same on all of them. `span` is the grid span — a literal `col-span-*`,
 * so Tailwind generates it — and is the same one the record's view gives the
 * value (`ReadOnlyField`).
 */

interface BaseFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  label: string;
  span?: string;
  required?: boolean;
  /** Explained on demand, in an "i" beside the label — never a line under the field. */
  help?: string;
  testId: string;
}

const DEFAULT_SPAN = 'col-span-12 md:col-span-6';

/** `person-form-input-name` → `person-form-label-name` / `person-form-error-name`. */
function siblingTestId(testId: string, part: 'label' | 'error') {
  return testId.includes('-input-') ? testId.replace('-input-', `-${part}-`) : undefined;
}

/** Label, control and error — for a control the fields below don't cover (a date, a price). */
export function RecordField<TValues extends FieldValues>({
  name,
  label,
  span = DEFAULT_SPAN,
  required = false,
  help,
  testId,
  children,
}: BaseFieldProps<TValues> & {
  /** One element, which receives the field's id and `aria-*`. */
  children: (field: ControllerRenderProps<TValues, Path<TValues>>) => React.ReactElement;
}) {
  const form = useFormContext<TValues>();

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        // `content-start`: beside a taller field, the control stays right under its label.
        <FormItem className={cn('content-start', span)} required={required}>
          <FormLabel {...(help ? { help } : {})} data-testid={siblingTestId(testId, 'label')}>
            {label}
          </FormLabel>
          <FormControl>{children(field)}</FormControl>
          <FormMessage data-testid={siblingTestId(testId, 'error')} />
        </FormItem>
      )}
    />
  );
}

/** A line of text — with `mask`, formatted as it is typed (a document, a phone). */
export function TextField<TValues extends FieldValues>({
  name,
  label,
  span,
  required,
  help,
  testId,
  mask,
  ...inputProps
}: BaseFieldProps<TValues> &
  Omit<React.ComponentProps<typeof Input>, 'name' | 'value' | 'onChange' | 'required'> & {
    mask?: (value: string) => string;
  }) {
  return (
    <RecordField<TValues>
      {...{ name, label, testId }}
      {...(span ? { span } : {})}
      {...(required ? { required } : {})}
      {...(help ? { help } : {})}
    >
      {(field) => {
        const props = {
          autoComplete: 'off',
          ...inputProps,
          ...field,
          value: String(field.value ?? ''),
          'data-testid': testId,
        };

        return mask ? <MaskedInput {...props} mask={mask} /> : <Input {...props} />;
      }}
    </RecordField>
  );
}

export function TextareaField<TValues extends FieldValues>({
  name,
  label,
  span,
  required,
  help,
  testId,
  ...textareaProps
}: BaseFieldProps<TValues> &
  Omit<React.ComponentProps<typeof Textarea>, 'name' | 'value' | 'onChange' | 'required'>) {
  return (
    <RecordField<TValues>
      {...{ name, label, testId }}
      {...(span ? { span } : {})}
      {...(required ? { required } : {})}
      {...(help ? { help } : {})}
    >
      {(field) => (
        <Textarea
          rows={3}
          {...textareaProps}
          {...field}
          value={String(field.value ?? '')}
          data-testid={testId}
        />
      )}
    </RecordField>
  );
}

export function SelectField<TValues extends FieldValues>({
  name,
  label,
  span,
  required,
  help,
  testId,
  onValueChange,
  ...comboboxProps
}: BaseFieldProps<TValues> & {
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Runs after the field took the value. */
  onValueChange?: (value: string) => void;
}) {
  return (
    <RecordField<TValues>
      {...{ name, label, testId }}
      {...(span ? { span } : {})}
      {...(required ? { required } : {})}
      {...(help ? { help } : {})}
    >
      {(field) => (
        <Combobox
          {...comboboxProps}
          value={field.value ?? null}
          onChange={(value) => {
            field.onChange(value);
            onValueChange?.(value);
          }}
          data-testid={testId}
        />
      )}
    </RecordField>
  );
}

/** Whether the record is active: a switch, with the state written beside it. */
export function ActiveField<TValues extends FieldValues>({
  name,
  span = 'col-span-12 md:col-span-3',
  testId,
}: Pick<BaseFieldProps<TValues>, 'name' | 'span' | 'testId'>) {
  const t = useT();
  const form = useFormContext<TValues>();

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn('content-start', span)}>
          <FormLabel>{t('fsmUi.common.status')}</FormLabel>
          <div className="flex h-10 items-center gap-2.5 text-sm font-medium">
            <FormControl>
              <Switch
                checked={field.value === true}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                data-testid={testId}
              />
            </FormControl>
            <span aria-hidden="true">
              {t(field.value ? 'fsm.status.active' : 'fsm.status.inactive')}
            </span>
          </div>
        </FormItem>
      )}
    />
  );
}
