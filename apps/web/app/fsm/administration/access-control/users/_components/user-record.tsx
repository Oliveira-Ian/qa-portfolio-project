'use client';

import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { PRODUCT_LABELS, type AccountDto } from '@oliveira/schemas';
import { initialsOf } from '@/components/fsm/person-chip';
import { EditRecordButton } from '@/components/fsm/record-actions';
import { IconTile, ReadOnlyField, RecordHeader, SectionCard } from '@/components/fsm/record-layout';
import { ActivePill } from '@/components/fsm/status-pill';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';

/**
 * One member as the FSM sees them: who they are and the profile they hold in
 * it. What they can open and their role in the company are the Platform's
 * (Company admin › Members), so they are not shown here.
 */
export function FsmUserRecord({ account }: { account: AccountDto }) {
  const t = useT();

  return (
    <div className="flex flex-col gap-5" data-testid="user-record">
      <RecordHeader
        testId="user-header"
        tile={
          <IconTile size="lg" className="bg-fsm-avatar-1 text-base font-bold text-fsm-avatar-1-fg">
            {initialsOf(account.personName)}
          </IconTile>
        }
        overline={t('fsmUi.user.overline')}
        title={account.personName}
        titleTestId="user-record-title"
        chips={<ActivePill isActive={account.active} />}
        actions={
          <EditRecordButton
            href={ROUTES.fsm.users.edit(account.id)}
            testId="user-record-button-edit"
          />
        }
      />
      <SectionCard
        icon={KeyRound}
        title={t('accessControl.users.form.section', { product: PRODUCT_LABELS.FSM })}
        description={t('accessControl.users.form.sectionHelp')}
      >
        <ReadOnlyField
          label={t('accessControl.users.columns.profile')}
          value={
            account.profile ? (
              <Link
                href={ROUTES.fsm.profiles.view(account.profile.id)}
                className="hover:underline"
                data-testid="user-record-profile-link"
              >
                {account.profile.name}
              </Link>
            ) : (
              <span className="font-normal text-text-3">{t('accessControl.users.noProfile')}</span>
            )
          }
        />
        <ReadOnlyField label={t('accessControl.users.columns.email')} value={account.email} />
      </SectionCard>
    </div>
  );
}
