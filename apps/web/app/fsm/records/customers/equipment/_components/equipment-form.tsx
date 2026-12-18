'use client';

import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, Cog, IdCard, MapPin, NotebookPen, Wrench } from 'lucide-react';
import {
  EQUIPMENT_CRITICALITIES,
  EQUIPMENT_STATUSES,
  emptyEquipmentFormValues,
  equipmentToFormValues,
  equipmentWriteSchema,
  formatAddress,
  type AddressDto,
  type CustomerOptionDto,
  type EquipmentDto,
  type EquipmentFormValues,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { RecordField, SelectField, TextField, TextareaField } from '@/components/fsm/form-fields';
import { RecordEditor } from '@/components/fsm/record-editor';
import { OptionalBadge, SectionCard } from '@/components/fsm/record-layout';
import { AsyncCombobox } from '@/components/ui/async-combobox';
import { DatePicker } from '@/components/ui/date-picker';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveEquipmentAction, searchCustomerOptionsAction } from '../_actions/equipment-actions';

interface EquipmentFormProps {
  equipment?: EquipmentDto;
  /** The chosen customer, with its addresses — the record's, or one picked from a customer's sheet. */
  customer?: CustomerOptionDto | null;
}

const routes = ROUTES.fsm.equipment;
const THIRD = 'col-span-12 sm:col-span-6 md:col-span-4';

function addressLabel(address: AddressDto): string {
  const place = formatAddress(address);

  return address.label ? `${address.label} — ${place}` : place;
}

/**
 * Creating and editing a customer's equipment, in the sections its Details tab
 * shows. The customer is searched on the server; its addresses become the
 * choices for where the equipment is installed, and changing the customer
 * clears that choice.
 */
export function EquipmentForm({ equipment, customer }: EquipmentFormProps) {
  const t = useT();
  const [chosen, setChosen] = useState<CustomerOptionDto | null>(customer ?? null);
  // The customers the picker loaded, by id — choosing one brings its addresses.
  const loaded = useRef(new Map<string, CustomerOptionDto>());
  const { form, isPending, onSubmit } = useEntityForm<EquipmentFormValues>(
    zodResolver(equipmentWriteSchema),
    equipment
      ? equipmentToFormValues(equipment)
      : {
          ...emptyEquipmentFormValues,
          customerId: customer?.id ?? '',
          addressId: customer?.addresses.find((address) => address.isPrimary)?.id ?? '',
        },
    (values) => saveEquipmentAction(values, equipment?.id),
    {
      message: t(equipment ? 'fsm.equipment.form.updated' : 'fsm.equipment.form.created'),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const name = form.watch('name');
  const optional = <OptionalBadge label={t('fsmUi.common.optional')} />;

  async function loadCustomers(search: string) {
    const options = await searchCustomerOptionsAction(search);

    for (const option of options) {
      loaded.current.set(option.id, option);
    }

    return options.map((option) => ({
      value: option.id,
      label: option.name,
      description: option.document,
    }));
  }

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="equipment-form"
      isNew={!equipment}
      icon={Wrench}
      overline={t(equipment ? 'fsmUi.equipment.editing' : 'fsmUi.record.creating')}
      title={name || equipment?.name || t('fsm.equipment.form.newTitle')}
      cancelHref={equipment ? routes.view(equipment.id) : routes.list}
    >
      <SectionCard
        icon={MapPin}
        title={t('fsmUi.equipment.details.customerSite')}
        description={t('fsmUi.equipment.details.customerSiteBody')}
      >
        <RecordField<EquipmentFormValues>
          name="customerId"
          label={t('fsmUi.equipment.details.customer')}
          required
          testId="equipment-form-customer"
        >
          {(field) => (
            <AsyncCombobox
              value={field.value || null}
              selectedLabel={chosen?.name ?? null}
              loadOptions={loadCustomers}
              onChange={(value) => {
                const next = loaded.current.get(value);

                if (!next) {
                  return;
                }

                setChosen(next);
                field.onChange(value);
                form.setValue(
                  'addressId',
                  next.addresses.find((address) => address.isPrimary)?.id ?? '',
                  { shouldDirty: true },
                );
              }}
              placeholder={t('fsm.equipment.form.fields.customerPlaceholder')}
              emptyText={t('fsm.equipment.form.fields.customerEmpty')}
              data-testid="equipment-form-customer"
            />
          )}
        </RecordField>
        <SelectField<EquipmentFormValues>
          name="addressId"
          label={t('fsmUi.equipment.details.site')}
          help={t('fsm.equipment.form.fields.addressHelp')}
          options={[
            { value: '', label: t('fsm.equipment.form.fields.noAddress') },
            ...(chosen?.addresses ?? []).map((address) => ({
              value: address.id,
              label: addressLabel(address),
            })),
          ]}
          disabled={!chosen}
          placeholder={t('fsm.equipment.form.fields.addressPlaceholder')}
          emptyText={t('fsm.equipment.form.fields.addressEmpty')}
          testId="equipment-form-address"
        />
        <TextField<EquipmentFormValues>
          name="location"
          label={t('fsmUi.equipment.details.location')}
          placeholder={t('fsm.equipment.form.fields.locationPlaceholder')}
          span="col-span-12"
          testId="equipment-form-input-location"
        />
      </SectionCard>

      <SectionCard
        icon={IdCard}
        title={t('fsmUi.equipment.details.identification')}
        description={t('fsmUi.equipment.details.identificationBody')}
      >
        <TextField<EquipmentFormValues>
          name="name"
          label={t('fsmUi.equipment.details.name')}
          placeholder={t('fsm.equipment.form.fields.namePlaceholder')}
          required
          testId="equipment-form-input-name"
        />
        <TextField<EquipmentFormValues>
          name="tag"
          label={t('fsmUi.equipment.details.tag')}
          help={t('fsm.equipment.form.fields.tagHelp')}
          className="tabular"
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="equipment-form-input-tag"
        />
        <TextField<EquipmentFormValues>
          name="category"
          label={t('fsmUi.equipment.details.category')}
          placeholder={t('fsm.equipment.form.fields.categoryPlaceholder')}
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="equipment-form-input-category"
        />
        <TextField<EquipmentFormValues>
          name="manufacturer"
          label={t('fsmUi.equipment.details.manufacturer')}
          span={THIRD}
          testId="equipment-form-input-manufacturer"
        />
        <TextField<EquipmentFormValues>
          name="model"
          label={t('fsmUi.equipment.details.model')}
          span={THIRD}
          testId="equipment-form-input-model"
        />
        <TextField<EquipmentFormValues>
          name="serialNumber"
          label={t('fsmUi.equipment.details.serial')}
          className="tabular"
          span="col-span-12 md:col-span-4"
          testId="equipment-form-input-serialNumber"
        />
      </SectionCard>

      <SectionCard
        icon={CalendarClock}
        title={t('fsmUi.equipment.details.lifecycle')}
        description={t('fsmUi.equipment.details.lifecycleBody')}
      >
        {(
          [
            ['installedAt', 'installed'],
            ['warrantyUntil', 'warrantyUntil'],
          ] as const
        ).map(([field, label]) => (
          <RecordField<EquipmentFormValues>
            key={field}
            name={field}
            label={t(`fsmUi.equipment.details.${label}`)}
            span={THIRD}
            testId={`equipment-form-input-${field}`}
          >
            {({ value, onChange }) => (
              <DatePicker
                value={String(value ?? '')}
                onChange={onChange}
                placeholder={t('common.pickDate')}
                className="h-10 border-input px-3 text-[14.5px]"
                data-testid={`equipment-form-input-${field}`}
              />
            )}
          </RecordField>
        ))}
        <SelectField<EquipmentFormValues>
          name="status"
          label={t('fsmUi.equipment.details.status')}
          required
          options={EQUIPMENT_STATUSES.map((status) => ({
            value: status,
            label: t(`fsm.equipment.status.${status}`),
          }))}
          span="col-span-12 md:col-span-4"
          testId="equipment-form-status"
        />
      </SectionCard>

      <SectionCard
        icon={Cog}
        title={t('fsmUi.equipment.details.maintenance')}
        description={t('fsmUi.equipment.details.maintenanceBody')}
        badge={optional}
      >
        <SelectField<EquipmentFormValues>
          name="criticality"
          label={t('fsmUi.equipment.details.criticality')}
          options={[
            { value: '', label: t('fsmUi.equipment.details.noCriticality') },
            ...EQUIPMENT_CRITICALITIES.map((level) => ({
              value: level,
              label: t(`fsmUi.criticality.short.${level}`),
            })),
          ]}
          span={THIRD}
          testId="equipment-form-criticality"
        />
        <TextField<EquipmentFormValues>
          name="maintenanceIntervalDays"
          label={t('fsmUi.equipment.details.intervalField')}
          inputMode="numeric"
          className="tabular"
          placeholder={t('fsmUi.equipment.details.intervalPlaceholder')}
          span={THIRD}
          testId="equipment-form-input-interval"
        />
      </SectionCard>

      <SectionCard
        icon={NotebookPen}
        title={t('fsmUi.equipment.details.notes')}
        description={t('fsmUi.equipment.details.notesBody')}
        badge={optional}
      >
        <TextareaField<EquipmentFormValues>
          name="notes"
          label={t('fsmUi.equipment.details.notes')}
          span="col-span-12"
          testId="equipment-form-input-notes"
        />
      </SectionCard>
    </RecordEditor>
  );
}
