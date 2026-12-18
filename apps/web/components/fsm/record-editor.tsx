'use client';

import Link from 'next/link';
import { Check, type LucideIcon } from 'lucide-react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import {
  IconTile,
  RecordTabContent,
  recordTabClass,
  recordTabListClass,
} from '@/components/fsm/record-layout';
import { Pill } from '@/components/fsm/status-pill';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { useT } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils';

export interface EditorTab<TValues extends FieldValues> {
  key: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  /** The fields on this tab: its red error count, and where a failed save lands. */
  fields?: readonly Path<TValues>[];
  /** Part of the record, but not edited here — shown greyed. */
  disabled?: boolean;
}

interface RecordEditorProps<TValues extends FieldValues> {
  form: UseFormReturn<TValues, unknown, TValues>;
  onSubmit: () => Promise<void> | void;
  isPending: boolean;
  /** The form's `data-testid`, and the prefix of every other one here. */
  testId: string;
  isNew: boolean;
  /** The record's icon — the same one its view shows… */
  icon?: LucideIcon;
  /** …or its own tile, e.g. a customer's initials. */
  tile?: React.ReactNode;
  overline: string;
  title: string;
  /** Where Cancel goes: the record, or the list when creating. */
  cancelHref: string;
  /** In the save bar while nothing is wrong or unsaved ("Used by 12 work orders…"). */
  hint?: string;
  tabs?: EditorTab<TValues>[];
  currentTab?: string;
  onTabChange?: (key: string) => void;
  /** Outside the `<form>`: a dialog. */
  after?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Creating and editing any Oliveira FSM record (HANDOFF-FSM § 6): the edit
 * header — tile, "Editing …", the record's name, "Unsaved changes" — with
 * optional tabs on its bottom edge, then the sections, then the floating save
 * bar. It takes the page's whole width, the same as the record's view; the
 * sections' 12-column grids keep each field in proportion.
 *
 * With tabs, every panel stays mounted (the caller hides the others), so one
 * Save validates and keeps all of them; a save that fails opens the first tab
 * with an error.
 */
export function RecordEditor<TValues extends FieldValues>({
  form,
  onSubmit,
  isPending,
  testId,
  isNew,
  icon,
  tile,
  overline,
  title,
  cancelHref,
  hint,
  tabs = [],
  currentTab,
  onTabChange,
  after,
  children,
}: RecordEditorProps<TValues>) {
  const t = useT();
  const { errors, isDirty } = form.formState;
  const tabErrors = (tab: EditorTab<TValues>) =>
    (tab.fields ?? []).filter((field) => errors[field] !== undefined).length;
  const errorCount = Object.keys(errors).length;

  async function handleSave() {
    if (tabs.length > 0 && !(await form.trigger())) {
      // Asked of the form, not of this render's `errors`: they are only known now.
      const first = tabs.find((tab) =>
        tab.fields?.some((field) => form.getFieldState(field).invalid),
      );

      if (first) {
        onTabChange?.(first.key);
      }
    }

    await onSubmit();
  }

  return (
    <div data-testid={`${testId}-container`}>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
          className="flex flex-col gap-5"
          data-testid={testId}
        >
          <section className="rounded-xl border border-border bg-surface shadow-fsm-card">
            <div className="flex flex-wrap items-center gap-4 px-[22px] py-[18px]">
              {tile ?? <IconTile size="lg" {...(icon ? { icon } : {})} />}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="olv-overline text-text-3">{overline}</span>
                <h1
                  className="!text-[20px] !leading-[26px] font-semibold tracking-[-0.015em]"
                  data-testid={`${testId}-title`}
                >
                  {title}
                </h1>
              </div>
              {isDirty ? <Pill tone="warning">{t('fsmUi.record.unsaved')}</Pill> : null}
            </div>
            {tabs.length > 0 ? (
              <nav
                aria-label={t('fsmUi.record.tabsLabel')}
                className="border-t border-border px-2.5"
              >
                <ul role="tablist" className={recordTabListClass()}>
                  {tabs.map((tab) => {
                    const isCurrent = tab.key === currentTab;

                    return (
                      <li key={tab.key} role="presentation" className="flex xl:flex-1">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-disabled={tab.disabled || undefined}
                          title={tab.disabled ? t('fsmUi.record.readOnlyWhileEditing') : undefined}
                          onClick={() => !tab.disabled && onTabChange?.(tab.key)}
                          data-testid={`${testId}-tab-${tab.key}`}
                          className={cn(
                            recordTabClass({ isCurrent, isDisabled: tab.disabled ?? false }),
                            'w-full',
                          )}
                        >
                          <RecordTabContent
                            icon={tab.icon}
                            label={tab.label}
                            isCurrent={isCurrent}
                            count={tab.count}
                            errorCount={tabErrors(tab)}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ) : null}
          </section>

          <div className="flex flex-col gap-4">{children}</div>

          <div
            data-testid={`${testId}-actions`}
            data-sticky-actions
            className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-[22px] py-3.5 shadow-fsm-floating"
          >
            <span
              className={cn(
                'text-[12.5px]',
                errorCount > 0 ? 'font-medium text-fsm-overdue' : 'text-text-3',
              )}
            >
              {errorCount > 0
                ? t('fsmUi.record.needsAttention', { count: errorCount })
                : isDirty
                  ? t('fsmUi.record.unsaved')
                  : (hint ??
                    t(tabs.length > 0 ? 'fsmUi.record.saveHint' : 'fsmUi.record.requiredHint'))}
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" asChild data-testid={`${testId}-button-cancel`}>
                <Link href={cancelHref}>{t('fsmUi.record.cancel')}</Link>
              </Button>
              <Button
                type="submit"
                variant="confirm"
                disabled={isPending}
                loading={isPending}
                data-testid={`${testId}-button-save`}
              >
                <Check aria-hidden="true" />
                {t(isNew ? 'fsmUi.record.create' : 'fsmUi.record.save')}
              </Button>
            </div>
          </div>
        </form>
        {after}
      </Form>
    </div>
  );
}
