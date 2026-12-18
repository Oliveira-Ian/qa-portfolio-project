'use client';

import { Blocks, Contact, IdCard, MapPin } from 'lucide-react';
import type { BranchDto } from '@oliveira/schemas';
import { EditRecordButton, SeeWorkOrdersButton } from '@/components/fsm/record-actions';
import {
  IconTile,
  OptionalBadge,
  ReadOnlyField,
  RecordHeader,
  SectionCard,
} from '@/components/fsm/record-layout';
import { ActivePill } from '@/components/fsm/status-pill';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';

/** A branch, in the sections its form has. */
export function BranchRecord({
  branch,
  can,
}: {
  branch: BranchDto;
  can: { edit: boolean; viewWorkOrders: boolean };
}) {
  const t = useT();
  const { address } = branch;
  const optional = <OptionalBadge label={t('fsmUi.common.optional')} />;

  return (
    <div className="flex flex-col gap-5" data-testid="branch-record">
      <RecordHeader
        testId="branch-header"
        tile={<IconTile icon={Blocks} size="lg" />}
        overline={
          <>
            {t('fsmUi.branch.overline')}
            {' · '}
            <span className="font-mono tracking-normal">{branch.code}</span>
          </>
        }
        title={branch.name}
        titleTestId="branch-record-title"
        chips={<ActivePill isActive={branch.active} />}
        actions={
          <>
            {can.edit ? (
              <EditRecordButton
                href={ROUTES.fsm.branches.edit(branch.id)}
                testId="branch-form-button-edit"
              />
            ) : null}
            {can.viewWorkOrders ? (
              <SeeWorkOrdersButton
                filter="branch"
                value={branch.id}
                testId="branch-see-work-orders"
              />
            ) : null}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <SectionCard
          icon={IdCard}
          title={t('fsm.branches.form.sections.identification.title')}
          description={t('fsm.branches.form.sections.identification.body')}
        >
          <ReadOnlyField
            label={t('fsm.branches.form.fields.code')}
            value={branch.code}
            mono
            span="col-span-12 md:col-span-3"
          />
          <ReadOnlyField
            label={t('fsm.branches.form.fields.name')}
            value={branch.name}
            span="col-span-12 md:col-span-9"
          />
          <ReadOnlyField
            label={t('fsm.branches.form.fields.document')}
            value={branch.document}
            mono
            span="col-span-12 sm:col-span-6 md:col-span-4"
          />
          <ReadOnlyField
            label={t('fsm.branches.form.fields.stateRegistration')}
            value={branch.stateRegistration}
            mono
            span="col-span-12 sm:col-span-6 md:col-span-4"
          />
          <ReadOnlyField
            label={t('fsmUi.common.status')}
            value={<ActivePill isActive={branch.active} />}
            span="col-span-12 md:col-span-4"
          />
        </SectionCard>

        <SectionCard
          icon={Contact}
          title={t('fsm.branches.form.sections.contact.title')}
          description={t('fsm.branches.form.sections.contact.body')}
          badge={optional}
        >
          <ReadOnlyField
            label={t('fsm.branches.form.fields.email')}
            value={branch.email}
            span="col-span-12 md:col-span-8"
          />
          <ReadOnlyField
            label={t('fsm.branches.form.fields.phone')}
            value={branch.phone}
            span="col-span-12 md:col-span-4"
          />
        </SectionCard>

        <SectionCard
          icon={MapPin}
          title={t('fsm.branches.form.sections.address.title')}
          description={t('fsm.branches.form.sections.address.body')}
          badge={optional}
        >
          <ReadOnlyField
            label={t('common.address.zipCode')}
            value={address?.zipCode}
            mono
            span="col-span-12 md:col-span-2"
          />
          <ReadOnlyField
            label={t('common.address.street')}
            value={address?.street}
            span="col-span-12 md:col-span-5"
          />
          <ReadOnlyField
            label={t('common.address.number')}
            value={address?.number}
            span="col-span-12 md:col-span-2"
          />
          <ReadOnlyField
            label={t('common.address.complement')}
            value={address?.complement}
            span="col-span-12 md:col-span-3"
          />
          <ReadOnlyField
            label={t('common.address.district')}
            value={address?.district}
            span="col-span-12 md:col-span-4"
          />
          <ReadOnlyField
            label={t('common.address.city')}
            value={address?.city}
            span="col-span-12 md:col-span-5"
          />
          <ReadOnlyField
            label={t('common.address.state')}
            value={address?.state}
            span="col-span-12 md:col-span-3"
          />
        </SectionCard>
      </div>
    </div>
  );
}
