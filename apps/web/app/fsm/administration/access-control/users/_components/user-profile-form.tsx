'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import {
  PRODUCT_LABELS,
  accountProfileFormSchema,
  type AccountDto,
  type AccountProfileFormValues,
  type ProfileDto,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { SelectField } from '@/components/fsm/form-fields';
import { initialsOf } from '@/components/fsm/person-chip';
import { RecordEditor } from '@/components/fsm/record-editor';
import { IconTile, ReadOnlyField, SectionCard } from '@/components/fsm/record-layout';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { setFsmProfileAction } from '../_actions/user-actions';

/**
 * Picks the member's one profile in the FSM — or none, which leaves them able
 * to open the product and do nothing in it. Who they are is the Platform's, so
 * it is read here, not edited.
 */
export function FsmUserProfileForm({
  account,
  profiles,
}: {
  account: AccountDto;
  profiles: ProfileDto[];
}) {
  const t = useT();
  const recordHref = ROUTES.fsm.users.view(account.id);
  const { form, isPending, onSubmit } = useEntityForm<AccountProfileFormValues>(
    zodResolver(accountProfileFormSchema),
    { profileId: account.profile ? String(account.profile.id) : '' },
    (values) => setFsmProfileAction(account.id, values),
    { message: t('accessControl.users.saved'), href: recordHref },
  );

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="user-profile-form"
      isNew={false}
      tile={
        <IconTile size="lg" className="bg-fsm-avatar-1 text-base font-bold text-fsm-avatar-1-fg">
          {initialsOf(account.personName)}
        </IconTile>
      }
      overline={t('fsmUi.user.editing')}
      title={account.personName}
      cancelHref={recordHref}
      hint={t('accessControl.users.form.sectionHelp')}
    >
      <SectionCard
        icon={KeyRound}
        title={t('accessControl.users.form.section', { product: PRODUCT_LABELS.FSM })}
        description={t('accessControl.users.form.lead', { product: PRODUCT_LABELS.FSM })}
      >
        <SelectField<AccountProfileFormValues>
          name="profileId"
          label={t('accessControl.users.columns.profile')}
          help={t('accessControl.users.form.help')}
          options={[
            { value: '', label: t('accessControl.users.noProfile') },
            ...profiles.map((profile) => ({ value: String(profile.id), label: profile.name })),
          ]}
          placeholder={t('accessControl.users.noProfile')}
          emptyText={t('accessControl.users.form.noMatch')}
          testId="user-profile-form-profile"
        />
        <ReadOnlyField label={t('accessControl.users.columns.email')} value={account.email} />
      </SectionCard>
    </RecordEditor>
  );
}
