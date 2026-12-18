'use client';

import { IdCard } from 'lucide-react';
import type { CatalogItemDto } from '@oliveira/schemas';
import { EditRecordButton } from '@/components/fsm/record-actions';
import {
  IconTile,
  ReadOnlyField,
  RecordFacts,
  RecordHeader,
  SectionCard,
} from '@/components/fsm/record-layout';
import { ActivePill } from '@/components/fsm/status-pill';
import { formatCurrency, formatDateMedium } from '@/lib/format';
import { formatDuration } from '@/lib/fsm-format';
import { useLocale, useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { CATALOG_ITEM_ICON } from './catalog-item-form';

/** A product or a service: what it costs and how it is counted, then what it is. */
export function CatalogItemRecord({ item, canEdit }: { item: CatalogItemDto; canEdit: boolean }) {
  const t = useT();
  const locale = useLocale();

  return (
    <div className="flex flex-col gap-5" data-testid="catalog-item-record">
      <RecordHeader
        testId="catalog-item-header"
        tile={<IconTile icon={CATALOG_ITEM_ICON[item.kind]} size="lg" />}
        overline={
          <>
            {t(`fsm.catalogItems.kind.${item.kind}`)}
            {item.code ? (
              <>
                {' · '}
                <span className="font-mono tracking-normal">{item.code}</span>
              </>
            ) : null}
          </>
        }
        title={item.name}
        titleTestId="catalog-item-record-title"
        chips={<ActivePill isActive={item.active} />}
        actions={
          canEdit ? (
            <EditRecordButton
              href={ROUTES.fsm.catalogItems.edit(item.id)}
              testId="catalog-item-form-button-edit"
            />
          ) : null
        }
        strip={
          <RecordFacts
            facts={[
              {
                label: t('fsm.catalogItems.form.fields.price'),
                value: formatCurrency(item.price === null ? null : Number(item.price)),
              },
              { label: t('fsm.catalogItems.form.fields.unit'), value: item.unit },
              ...(item.kind === 'SERVICE'
                ? [
                    {
                      label: t('fsmUi.workOrderForm.duration'),
                      value: item.estimatedMinutes ? formatDuration(item.estimatedMinutes, t) : '—',
                    },
                  ]
                : []),
              {
                label: t('fsmUi.record.updated'),
                value: formatDateMedium(item.updatedAt, locale),
              },
            ]}
          />
        }
      />
      <SectionCard
        icon={IdCard}
        title={t('fsm.catalogItems.form.sections.identification.title')}
        description={t('fsm.catalogItems.form.sections.identification.body')}
      >
        <ReadOnlyField label={t('fsm.catalogItems.form.fields.name')} value={item.name} />
        <ReadOnlyField
          label={t('fsm.catalogItems.form.fields.code')}
          value={item.code}
          mono
          span="col-span-6 md:col-span-3"
        />
        <ReadOnlyField
          label={t('fsm.catalogItems.form.fields.kind')}
          value={t(`fsm.catalogItems.kind.${item.kind}`)}
          span="col-span-6 md:col-span-3"
        />
        <ReadOnlyField
          label={t('fsm.catalogItems.form.fields.description')}
          value={item.description}
          multiline
          span="col-span-12"
        />
      </SectionCard>
    </div>
  );
}
