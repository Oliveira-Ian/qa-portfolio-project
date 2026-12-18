'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Resolver } from 'react-hook-form';
import { ClipboardList, Contact, IdCard, MapPin, Wrench } from 'lucide-react';
import {
  customerFormSchema,
  customerToFormValues,
  emptyCustomerFormValues,
  type CustomerDto,
  type CustomerFormValues,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { initialsOf } from '@/components/fsm/person-chip';
import { RecordEditor, type EditorTab } from '@/components/fsm/record-editor';
import { IconTile } from '@/components/fsm/record-layout';
import { PersonAddressCards, PersonContactCards } from '@/components/people/person-form-fields';
import { useExistingRecordOffer } from '@/components/people/use-existing-record-offer';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { linkCustomerAction, saveCustomerAction } from '../_actions/customer-actions';
import { CustomerDetailsFields } from './customer-details-fields';

interface CustomerFormProps {
  mode: 'create' | 'edit';
  customer?: CustomerDto;
  branches: { id: string; code: string; name: string }[];
}

const routes = ROUTES.fsm.customers;

/**
 * Creating and editing a customer (boards FSM-08a–c): the same three tabs —
 * Details, Sites, Contacts — all mounted at once so one Save checks and keeps
 * every tab. While editing, Equipment and Work orders show greyed: they are
 * the record's, not edited here.
 */
export function CustomerForm({ customer, branches }: CustomerFormProps) {
  const t = useT();
  const [tab, setTab] = useState('details');
  const existingRecord = useExistingRecordOffer(linkCustomerAction, routes.edit);
  const { form, isPending, onSubmit } = useEntityForm<CustomerFormValues>(
    zodResolver(customerFormSchema) as Resolver<CustomerFormValues, unknown, CustomerFormValues>,
    customer ? customerToFormValues(customer) : emptyCustomerFormValues,
    customer
      ? (values) => saveCustomerAction(values, customer.id)
      : existingRecord.offering(saveCustomerAction),
    {
      message: t(customer ? 'fsm.customers.form.updated' : 'fsm.customers.form.created'),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const values = form.watch();

  const tabs: EditorTab<CustomerFormValues>[] = [
    {
      key: 'details',
      label: t('fsmUi.customer.tabs.details'),
      icon: IdCard,
      fields: [
        'name',
        'tradeName',
        'documentType',
        'document',
        'stateRegistration',
        'municipalRegistration',
        'email',
        'phone',
        'mobile',
        'active',
        'notes',
        'serviceInstructions',
        'defaultBranchId',
      ],
    },
    {
      key: 'sites',
      label: t('fsmUi.customer.tabs.sites'),
      icon: MapPin,
      count: values.addresses.length,
      fields: ['addresses'],
    },
    {
      key: 'contacts',
      label: t('fsmUi.customer.tabs.contacts'),
      icon: Contact,
      count: values.contacts.length,
      fields: ['contacts'],
    },
    ...(customer
      ? [
          {
            key: 'equipment',
            label: t('fsmUi.customer.tabs.equipment'),
            icon: Wrench,
            count: customer.equipmentCount,
            disabled: true,
          },
          {
            key: 'work-orders',
            label: t('fsmUi.customer.tabs.workOrders'),
            icon: ClipboardList,
            count: customer.workOrderCount,
            disabled: true,
          },
        ]
      : []),
  ];

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="customer-form"
      isNew={!customer}
      tile={
        <IconTile size="lg" className="bg-fsm-avatar-1 text-base font-bold text-fsm-avatar-1-fg">
          {values.name ? (
            initialsOf(values.tradeName || values.name)
          ) : (
            <IdCard className="size-[22px]" />
          )}
        </IconTile>
      }
      overline={t(customer ? 'fsmUi.customer.editing' : 'fsmUi.record.creating')}
      title={values.name || customer?.person.name || t('fsmUi.customer.newTitle')}
      cancelHref={customer ? routes.view(customer.id) : routes.list}
      tabs={tabs}
      currentTab={tab}
      onTabChange={setTab}
      after={existingRecord.dialog}
    >
      {/* Every tab stays mounted (hidden), so validation and Save cover all of them. */}
      <div hidden={tab !== 'details'} className="flex flex-col gap-4">
        <CustomerDetailsFields branches={branches} />
      </div>
      <div hidden={tab !== 'sites'} className="flex flex-col gap-4">
        <PersonAddressCards wide />
        <p className="m-0 text-[12.5px] text-text-3">{t('fsmUi.customer.sites.rule')}</p>
      </div>
      <div hidden={tab !== 'contacts'}>
        <PersonContactCards wide />
      </div>
    </RecordEditor>
  );
}
