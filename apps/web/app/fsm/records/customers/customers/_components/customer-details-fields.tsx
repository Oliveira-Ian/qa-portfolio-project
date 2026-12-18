'use client';

import { Contact, IdCard, NotebookPen, ShieldAlert } from 'lucide-react';
import { useFormContext, useWatch } from 'react-hook-form';
import type { CustomerFormValues, DocumentType } from '@oliveira/schemas';
import { ActiveField, SelectField, TextField, TextareaField } from '@/components/fsm/form-fields';
import { OptionalBadge, SectionCard } from '@/components/fsm/record-layout';
import { useT } from '@/lib/i18n/provider';
import { maskDocument, maskPhone } from '@/lib/masks';

/**
 * The customer's Details tab (board FSM-08a): the same sections, in the same
 * order and on the same grid as the record shows them. The fields are the
 * person's, so they keep the person form's `data-testid`s.
 */
export function CustomerDetailsFields({
  branches,
}: {
  branches: { id: string; code: string; name: string }[];
}) {
  const t = useT();
  const form = useFormContext<CustomerFormValues>();
  const documentType = useWatch({ control: form.control, name: 'documentType' });
  const optional = <OptionalBadge label={t('fsmUi.common.optional')} />;

  return (
    <>
      <SectionCard
        icon={IdCard}
        title={t('fsmUi.customer.details.identification')}
        description={t('fsmUi.customer.details.identificationBody')}
        testId="person-form-section-identification"
      >
        <TextField<CustomerFormValues>
          name="name"
          label={t('fsmUi.customer.details.name')}
          help={t('erp.people.form.fields.nameHelp')}
          placeholder={t('erp.people.form.fields.namePlaceholder')}
          autoComplete="organization"
          required
          span="col-span-12 md:col-span-8"
          testId="person-form-input-name"
        />
        <TextField<CustomerFormValues>
          name="tradeName"
          label={t('fsmUi.customer.details.tradeName')}
          help={t('erp.people.form.fields.tradeNameHelp')}
          span="col-span-12 md:col-span-4"
          testId="person-form-input-trade-name"
        />
        <SelectField<CustomerFormValues>
          name="documentType"
          label={t('fsmUi.customer.details.documentType')}
          placeholder={t('erp.people.form.fields.select')}
          options={[
            { value: 'CPF', label: 'CPF' },
            { value: 'CNPJ', label: 'CNPJ' },
          ]}
          // CPF and CNPJ mask differently: what is already typed is reformatted.
          onValueChange={(value) =>
            form.setValue(
              'document',
              maskDocument(form.getValues('document'), value as DocumentType),
              { shouldValidate: form.formState.isSubmitted },
            )
          }
          span="col-span-12 sm:col-span-6 md:col-span-3 xl:col-span-2"
          testId="person-form-input-document-type"
        />
        <TextField<CustomerFormValues>
          name="document"
          label={t('fsmUi.customer.details.document')}
          mask={(value) => maskDocument(value, documentType ?? 'CPF')}
          inputMode="numeric"
          spellCheck={false}
          className="tabular"
          placeholder={documentType === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'}
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="person-form-input-document"
        />
        {documentType === 'CNPJ' ? (
          <>
            <TextField<CustomerFormValues>
              name="stateRegistration"
              label={t('fsmUi.customer.details.stateRegistration')}
              className="tabular"
              span="col-span-12 sm:col-span-6 md:col-span-3"
              testId="person-form-input-state-registration"
            />
            <TextField<CustomerFormValues>
              name="municipalRegistration"
              label={t('fsmUi.customer.details.municipalRegistration')}
              className="tabular"
              span="col-span-12 sm:col-span-6 md:col-span-3 xl:col-span-2"
              testId="person-form-input-municipal-registration"
            />
          </>
        ) : null}
        <ActiveField<CustomerFormValues>
          name="active"
          span="col-span-12 md:col-span-3 xl:col-span-2"
          testId="person-form-checkbox-active"
        />
      </SectionCard>

      <SectionCard
        icon={Contact}
        title={t('fsmUi.customer.details.contact')}
        description={t('fsmUi.customer.details.contactBody')}
        badge={optional}
        testId="person-form-section-contact"
      >
        <TextField<CustomerFormValues>
          name="email"
          label={t('fsmUi.customer.details.email')}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="contact@example.com"
          span="col-span-12 md:col-span-6"
          testId="person-form-input-email"
        />
        <TextField<CustomerFormValues>
          name="phone"
          label={t('fsmUi.customer.details.phone')}
          mask={maskPhone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className="tabular"
          placeholder="(11) 3456-7890"
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="person-form-input-phone"
        />
        <TextField<CustomerFormValues>
          name="mobile"
          label={t('fsmUi.customer.details.mobile')}
          mask={maskPhone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className="tabular"
          placeholder="(11) 98765-4321"
          span="col-span-12 sm:col-span-6 md:col-span-3"
          testId="person-form-input-mobile"
        />
      </SectionCard>

      <SectionCard
        icon={ShieldAlert}
        title={t('fsmUi.customer.details.service')}
        description={t('fsmUi.customer.details.serviceBody')}
        badge={optional}
      >
        <TextareaField<CustomerFormValues>
          name="serviceInstructions"
          label={t('fsmUi.customer.details.instructions')}
          maxLength={1000}
          placeholder={t('fsmUi.customer.details.instructionsPlaceholder')}
          span="col-span-12 md:col-span-8"
          testId="customer-form-input-instructions"
        />
        <SelectField<CustomerFormValues>
          name="defaultBranchId"
          label={t('fsmUi.customer.details.defaultBranch')}
          options={[
            { value: '', label: t('fsmUi.customer.details.noBranch') },
            ...branches.map((branch) => ({
              value: branch.id,
              label: `${branch.code} · ${branch.name}`,
            })),
          ]}
          span="col-span-12 md:col-span-4"
          testId="customer-form-branch"
        />
      </SectionCard>

      <SectionCard
        icon={NotebookPen}
        title={t('fsmUi.customer.details.notes')}
        description={t('fsmUi.customer.details.notesBody')}
        badge={optional}
        testId="person-form-section-notes"
      >
        <TextareaField<CustomerFormValues>
          name="notes"
          label={t('fsmUi.customer.details.notes')}
          placeholder={t('erp.people.form.fields.notesPlaceholder')}
          span="col-span-12"
          testId="person-form-input-notes"
        />
      </SectionCard>
    </>
  );
}
