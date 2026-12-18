'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Blocks, Contact, IdCard, MapPin } from 'lucide-react';
import type { Resolver } from 'react-hook-form';
import {
  branchToFormValues,
  branchWriteSchema,
  emptyBranchFormValues,
  type BranchDto,
  type BranchFormValues,
} from '@oliveira/schemas';
import { AddressFields } from '@/components/forms/address-fields';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { ActiveField, TextField } from '@/components/fsm/form-fields';
import { RecordEditor } from '@/components/fsm/record-editor';
import { OptionalBadge, SectionCard } from '@/components/fsm/record-layout';
import { useT } from '@/lib/i18n/provider';
import { maskDocument, maskPhone } from '@/lib/masks';
import { ROUTES } from '@/lib/navigation/routes';
import { saveBranchAction } from '../_actions/branch-actions';

const routes = ROUTES.fsm.branches;

/** Creating and editing a branch. */
export function BranchForm({ branch }: { branch?: BranchDto }) {
  const t = useT();
  const { form, isPending, onSubmit } = useEntityForm<BranchFormValues>(
    zodResolver(branchWriteSchema) as Resolver<BranchFormValues, unknown, BranchFormValues>,
    branch ? branchToFormValues(branch) : emptyBranchFormValues,
    (values) => saveBranchAction(values, branch?.id),
    {
      message: t(branch ? 'fsm.branches.form.updated' : 'fsm.branches.form.created'),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const name = form.watch('name');
  const optional = <OptionalBadge label={t('fsmUi.common.optional')} />;

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="branch-form"
      isNew={!branch}
      icon={Blocks}
      overline={t(branch ? 'fsmUi.branch.editing' : 'fsmUi.record.creating')}
      title={name || branch?.name || t('fsm.branches.form.newTitle')}
      cancelHref={branch ? routes.view(branch.id) : routes.list}
    >
      <SectionCard
        icon={IdCard}
        title={t('fsm.branches.form.sections.identification.title')}
        description={t('fsm.branches.form.sections.identification.body')}
      >
        <TextField<BranchFormValues>
          name="code"
          label={t('fsm.branches.form.fields.code')}
          help={t('fsm.branches.form.fields.codeHelp')}
          required
          span="col-span-12 md:col-span-3"
          testId="branch-form-input-code"
        />
        <TextField<BranchFormValues>
          name="name"
          label={t('fsm.branches.form.fields.name')}
          required
          span="col-span-12 md:col-span-9"
          testId="branch-form-input-name"
        />
        <TextField<BranchFormValues>
          name="document"
          label={t('fsm.branches.form.fields.document')}
          help={t('fsm.branches.form.fields.documentHelp')}
          mask={(value) => maskDocument(value, 'CNPJ')}
          inputMode="numeric"
          className="tabular"
          placeholder="00.000.000/0000-00"
          span="col-span-12 sm:col-span-6 md:col-span-4"
          testId="branch-form-input-document"
        />
        <TextField<BranchFormValues>
          name="stateRegistration"
          label={t('fsm.branches.form.fields.stateRegistration')}
          className="tabular"
          span="col-span-12 sm:col-span-6 md:col-span-4"
          testId="branch-form-input-stateRegistration"
        />
        <ActiveField<BranchFormValues>
          name="active"
          span="col-span-12 md:col-span-4"
          testId="branch-form-checkbox-active"
        />
      </SectionCard>

      <SectionCard
        icon={Contact}
        title={t('fsm.branches.form.sections.contact.title')}
        description={t('fsm.branches.form.sections.contact.body')}
        badge={optional}
      >
        <TextField<BranchFormValues>
          name="email"
          label={t('fsm.branches.form.fields.email')}
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          span="col-span-12 md:col-span-8"
          testId="branch-form-input-email"
        />
        <TextField<BranchFormValues>
          name="phone"
          label={t('fsm.branches.form.fields.phone')}
          mask={maskPhone}
          type="tel"
          inputMode="tel"
          className="tabular"
          span="col-span-12 md:col-span-4"
          testId="branch-form-input-phone"
        />
      </SectionCard>

      <SectionCard
        icon={MapPin}
        title={t('fsm.branches.form.sections.address.title')}
        description={t('fsm.branches.form.sections.address.body')}
        badge={optional}
      >
        <div className="col-span-12">
          <AddressFields<BranchFormValues>
            prefix="address."
            wide
            testIdPrefix="branch-form-address"
          />
        </div>
      </SectionCard>
    </RecordEditor>
  );
}
