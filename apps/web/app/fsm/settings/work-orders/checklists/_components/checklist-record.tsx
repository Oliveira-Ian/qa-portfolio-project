'use client';

import Link from 'next/link';
import { Camera, ClipboardCheck, ListOrdered } from 'lucide-react';
import type { ChecklistQuestion, ChecklistTemplateDto } from '@oliveira/schemas';
import { EditRecordButton } from '@/components/fsm/record-actions';
import {
  IconTile,
  ReadOnlyField,
  RecordFacts,
  RecordHeader,
  SectionCard,
} from '@/components/fsm/record-layout';
import { ActivePill, Pill } from '@/components/fsm/status-pill';
import { formatDateMedium } from '@/lib/format';
import { formatRange } from '@/lib/fsm-checklist';
import { useLocale, useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { cn } from '@/lib/utils';

const COLUMNS =
  'md:grid md:grid-cols-[28px_minmax(0,1fr)_minmax(0,260px)_110px_72px] md:items-center md:gap-4';

const needsPhoto = (item: ChecklistQuestion) => item.requiresPhoto || item.type === 'PHOTO';

/** A checklist, read the way the technician goes through it: one line per item, in order. */
export function ChecklistRecord({ checklist }: { checklist: ChecklistTemplateDto }) {
  const t = useT();
  const locale = useLocale();

  return (
    <div className="flex flex-col gap-5" data-testid="checklist-record">
      <RecordHeader
        testId="checklist-header"
        tile={<IconTile icon={ClipboardCheck} size="lg" />}
        overline={t('fsmUi.checklist.overline')}
        title={checklist.name}
        titleTestId="checklist-record-title"
        chips={<ActivePill isActive={checklist.active} />}
        actions={
          <EditRecordButton
            href={ROUTES.fsm.checklists.edit(checklist.id)}
            testId="checklist-form-button-edit"
          />
        }
        strip={
          <RecordFacts
            facts={[
              { label: t('fsmUi.checklist.items'), value: checklist.items.length },
              {
                label: t('fsmUi.checklist.required'),
                value: checklist.items.filter((item) => item.required).length,
              },
              {
                label: t('fsmUi.checklist.withPhoto'),
                value: checklist.items.filter(needsPhoto).length,
              },
              {
                label: t('fsmUi.record.updated'),
                value: formatDateMedium(checklist.updatedAt, locale),
              },
            ]}
          />
        }
      />

      <div className="flex flex-col gap-4">
        <SectionCard
          icon={ClipboardCheck}
          title={t('fsmProof.checklists.form.section')}
          description={t('fsmProof.checklists.form.sectionBody')}
        >
          <ReadOnlyField
            label={t('fsmProof.checklists.form.description')}
            value={checklist.description}
            multiline
            span="col-span-12 md:col-span-8"
          />
          <ReadOnlyField
            label={t('fsmUi.checklist.types')}
            value={
              checklist.types.length > 0 ? (
                <span className="flex flex-wrap gap-x-3 gap-y-1 py-1.5">
                  {checklist.types.map((type) => (
                    <Link
                      key={type.id}
                      href={ROUTES.fsm.workOrderTypes.view(type.id)}
                      className="hover:underline"
                      data-testid={`checklist-type-${type.id}`}
                    >
                      {type.name}
                    </Link>
                  ))}
                </span>
              ) : (
                <span className="font-normal text-text-3">
                  {t('fsmProof.checklists.form.unused')}
                </span>
              )
            }
            span="col-span-12 md:col-span-4"
          />
        </SectionCard>

        <SectionCard
          icon={ListOrdered}
          title={t('fsmProof.checklists.form.items')}
          description={t('fsmProof.checklists.form.itemsBody')}
          testId="checklist-record-items"
        >
          <div className="col-span-12">
            <div
              aria-hidden="true"
              className={cn(
                'hidden border-b border-border pb-2 text-[12.5px] font-medium text-text-3',
                COLUMNS,
              )}
            >
              <span />
              <span>{t('fsmUi.checklist.question')}</span>
              <span>{t('fsmUi.checklist.answer')}</span>
              <span />
              <span>{t('fsmUi.checklist.photo')}</span>
            </div>
            <ol className="m-0 list-none divide-y divide-border p-0">
              {checklist.items.map((item, index) => {
                const range =
                  item.type === 'NUMBER' ? (formatRange(item, t, locale) ?? item.unit) : null;
                const detail = item.type === 'CHOICE' ? item.options.join(' / ') : range;

                return (
                  <li
                    key={index}
                    className={cn('relative flex flex-col gap-1.5 py-3 max-md:pl-9', COLUMNS)}
                    data-testid={`checklist-record-item-${index}`}
                  >
                    <span className="text-right text-[13px] font-semibold text-text-3 tabular-nums max-md:absolute max-md:left-0 max-md:w-6">
                      {index + 1}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm font-semibold">{item.label}</span>
                      {item.help ? (
                        <span className="text-[12.5px] text-text-3">{item.help}</span>
                      ) : null}
                    </span>
                    <span className="flex min-w-0 flex-col text-[13.5px]">
                      {t(`fsmProof.checklists.types.${item.type}`)}
                      {detail ? <span className="text-[12.5px] text-text-3">{detail}</span> : null}
                    </span>
                    <span>
                      {item.required ? (
                        <Pill tone="cancelled">{t('fsmProof.checklist.required')}</Pill>
                      ) : (
                        <span className="text-[13px] text-text-3">
                          {t('fsmUi.checklist.optional')}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1.5 text-[13px] max-md:empty:hidden">
                      {needsPhoto(item) ? (
                        <>
                          <Camera aria-hidden="true" className="size-4 text-text-3" />
                          {t('fsmUi.common.yes')}
                        </>
                      ) : (
                        <span className="text-text-muted max-md:hidden">—</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
