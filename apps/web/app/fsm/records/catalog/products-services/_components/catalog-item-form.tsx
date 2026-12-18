'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleDollarSign, Hammer, IdCard, Package } from 'lucide-react';
import {
  CATALOG_ITEM_KINDS,
  catalogItemToFormValues,
  catalogItemWriteSchema,
  emptyCatalogItemFormValues,
  type CatalogItemDto,
  type CatalogItemFormValues,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import {
  ActiveField,
  RecordField,
  SelectField,
  TextField,
  TextareaField,
} from '@/components/fsm/form-fields';
import { ChoiceCards } from '@/components/fsm/option-card';
import { RecordEditor } from '@/components/fsm/record-editor';
import { SectionCard } from '@/components/fsm/record-layout';
import { CurrencyInput } from '@/components/ui/currency-input';
import { formatDuration } from '@/lib/fsm-format';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveCatalogItemAction } from '../_actions/catalog-item-actions';

const routes = ROUTES.fsm.catalogItems;

export const CATALOG_ITEM_ICON = { PRODUCT: Package, SERVICE: Hammer } as const;

/** Creating and editing a product or a service. */
export function CatalogItemForm({ item }: { item?: CatalogItemDto }) {
  const t = useT();
  const { form, isPending, onSubmit } = useEntityForm<CatalogItemFormValues>(
    zodResolver(catalogItemWriteSchema),
    item ? catalogItemToFormValues(item) : emptyCatalogItemFormValues,
    (values) => saveCatalogItemAction(values, item?.id),
    {
      message: t(item ? 'fsm.catalogItems.form.updated' : 'fsm.catalogItems.form.created'),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const { kind, name } = form.watch();

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="catalog-item-form"
      isNew={!item}
      icon={CATALOG_ITEM_ICON[kind]}
      overline={t(item ? `fsmUi.catalogItem.editing.${kind}` : 'fsmUi.record.creating')}
      title={name || item?.name || t('fsm.catalogItems.form.newTitle')}
      cancelHref={item ? routes.view(item.id) : routes.list}
    >
      <SectionCard
        icon={IdCard}
        title={t('fsm.catalogItems.form.sections.identification.title')}
        description={t('fsm.catalogItems.form.sections.identification.body')}
      >
        <RecordField<CatalogItemFormValues>
          name="kind"
          label={t('fsm.catalogItems.form.fields.kind')}
          required
          span="col-span-12"
          testId="catalog-item-form-kind"
        >
          {(field) => (
            <ChoiceCards
              label={t('fsm.catalogItems.form.fields.kind')}
              value={String(field.value)}
              onChange={field.onChange}
              testId="catalog-item-form-kind"
              options={CATALOG_ITEM_KINDS.map((value) => ({
                value,
                title: t(`fsm.catalogItems.kind.${value}`),
                description: t(`fsmUi.catalogItem.kindBody.${value}`),
                icon: CATALOG_ITEM_ICON[value],
                testId: `catalog-item-form-kind-${value.toLowerCase()}`,
              }))}
            />
          )}
        </RecordField>
        <TextField<CatalogItemFormValues>
          name="name"
          label={t('fsm.catalogItems.form.fields.name')}
          required
          testId="catalog-item-form-input-name"
        />
        <TextField<CatalogItemFormValues>
          name="code"
          label={t('fsm.catalogItems.form.fields.code')}
          help={t('fsm.catalogItems.form.fields.codeHelp')}
          className="tabular"
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="catalog-item-form-input-code"
        />
        <ActiveField<CatalogItemFormValues>
          name="active"
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="catalog-item-form-checkbox-active"
        />
        <TextareaField<CatalogItemFormValues>
          name="description"
          label={t('fsm.catalogItems.form.fields.description')}
          span="col-span-12"
          testId="catalog-item-form-input-description"
        />
      </SectionCard>

      <SectionCard
        icon={CircleDollarSign}
        title={t('fsm.catalogItems.form.sections.pricing.title')}
        description={t('fsm.catalogItems.form.sections.pricing.body')}
      >
        <TextField<CatalogItemFormValues>
          name="unit"
          label={t('fsm.catalogItems.form.fields.unit')}
          help={t('fsm.catalogItems.form.fields.unitHelp')}
          required
          className="uppercase"
          maxLength={10}
          span="col-span-12 sm:col-span-6 md:col-span-4"
          testId="catalog-item-form-input-unit"
        />
        <RecordField<CatalogItemFormValues>
          name="price"
          label={t('fsm.catalogItems.form.fields.price')}
          span="col-span-12 sm:col-span-6 md:col-span-4"
          testId="catalog-item-form-input-price"
        >
          {(field) => (
            <CurrencyInput
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value === '' ? null : Number(field.value)}
              onChange={(amount) => field.onChange(amount === null ? '' : amount.toFixed(2))}
              className="tabular"
              data-testid="catalog-item-form-input-price"
            />
          )}
        </RecordField>
        {/* How long a service usually takes — a product has no duration. */}
        {kind === 'SERVICE' ? (
          <SelectField<CatalogItemFormValues>
            name="estimatedMinutes"
            label={t('fsmUi.workOrderForm.duration')}
            options={[
              { value: '', label: t('fsmUi.workOrderForm.noDuration') },
              ...[15, 30, 45, 60, 90, 120, 180, 240].map((minutes) => ({
                value: String(minutes),
                label: formatDuration(minutes, t),
              })),
            ]}
            span="col-span-12 md:col-span-4"
            testId="catalog-item-form-duration"
          />
        ) : null}
      </SectionCard>
    </RecordEditor>
  );
}
