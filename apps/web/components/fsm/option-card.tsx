'use client';

import { Check, Minus, type LucideIcon } from 'lucide-react';
import { useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { IconTile } from '@/components/fsm/record-layout';
import { Pill } from '@/components/fsm/status-pill';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils';

/*
 * Choices and rules of an FSM form (HANDOFF-FSM § 5.2): a segmented control
 * for a few short options, cards when each option needs a line of explanation,
 * and a switch for a rule that is on or off.
 */

interface SegmentedProps {
  options: { value: string; content: React.ReactNode; testId?: string }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  testId?: string;
  /** The grid's columns, e.g. `grid-cols-4`. */
  className: string;
}

/** Equal-width segments: one of a few short options, e.g. a priority. */
export function Segmented({ options, value, onChange, label, testId, className }: SegmentedProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      className={cn('grid gap-0.5 rounded-[10px] bg-fsm-track p-[3px]', className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          data-testid={option.testId}
          className={cn(
            'flex h-[34px] min-w-0 items-center justify-center rounded-[7px] outline-none hover:bg-white/50 focus-visible:shadow-[0_0_0_2px_var(--olv-accent-600)]',
            value === option.value &&
              'bg-surface shadow-[0_1px_2px_rgba(16,24,40,.1),0_0_0_1px_rgba(16,24,40,.04)] hover:bg-surface',
          )}
        >
          {option.content}
        </button>
      ))}
    </div>
  );
}

interface ChoiceCardsProps {
  options: {
    value: string;
    title: string;
    description: string;
    icon: LucideIcon;
    testId?: string;
  }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  testId?: string;
}

/** Cards side by side: one of two options, each explained in a line. */
export function ChoiceCards({ options, value, onChange, label, testId }: ChoiceCardsProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      className="grid gap-2.5 sm:grid-cols-2"
    >
      {options.map((option) => {
        const isSelected = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            data-testid={option.testId}
            className={cn(
              'flex min-w-0 items-center gap-3 rounded-[10px] border border-border bg-surface px-3.5 py-3 text-left transition-colors outline-none hover:bg-surface-hover focus-visible:ring-focus',
              isSelected &&
                'border-accent-600 bg-accent-50 shadow-[inset_0_0_0_1px_var(--olv-accent-600)] hover:bg-accent-50',
            )}
          >
            <IconTile
              icon={option.icon}
              tone={isSelected ? 'accent' : 'slate'}
              {...(isSelected ? { className: 'bg-surface' } : {})}
            />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold">{option.title}</span>
              <span className="text-[12.5px] text-text-3">{option.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A rule that is on or off: the switch, what it is called and what it does. */
export function RuleField<TValues extends FieldValues>({
  name,
  title,
  description,
  testId,
  span = 'col-span-12 md:col-span-6',
}: {
  name: Path<TValues>;
  title: string;
  description: string;
  testId: string;
  span?: string;
}) {
  const form = useFormContext<TValues>();

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={span}>
          <label className="flex h-full cursor-pointer items-start gap-3 rounded-[10px] border border-border px-4 py-3.5 hover:bg-surface-hover">
            <FormControl>
              <Switch
                checked={field.value === true}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                className="mt-0.5"
                aria-label={title}
                data-testid={testId}
              />
            </FormControl>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-semibold">{title}</span>
              <span className="text-[12.5px] text-text-3">{description}</span>
            </span>
          </label>
        </FormItem>
      )}
    />
  );
}

/** The same rule on the record: a mark and "Yes" or "No", never a disabled switch. */
export function RuleState({
  title,
  description,
  isOn,
  testId,
  span = 'col-span-12 md:col-span-6',
}: {
  title: string;
  description: string;
  isOn: boolean;
  testId?: string;
  span?: string;
}) {
  const t = useT();
  const Icon = isOn ? Check : Minus;

  return (
    <div
      className={cn('flex items-start gap-3 rounded-[10px] border border-border px-4 py-3.5', span)}
      data-testid={testId}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-[18px] shrink-0',
          isOn ? 'text-fsm-completed-fg' : 'text-text-muted',
        )}
      />
      <span className="mr-auto flex min-w-0 flex-col gap-0.5">
        <span className={cn('text-sm font-semibold', !isOn && 'text-text-2')}>{title}</span>
        <span className="text-[12.5px] text-text-3">{description}</span>
      </span>
      <Pill tone={isOn ? 'completed' : 'cancelled'}>
        {t(isOn ? 'fsmUi.common.yes' : 'fsmUi.common.no')}
      </Pill>
    </div>
  );
}
