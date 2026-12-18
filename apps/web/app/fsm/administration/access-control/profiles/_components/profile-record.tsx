'use client';

import { IdCard, KeyRound, ShieldCheck } from 'lucide-react';
import { PRODUCT_LABELS, type PermissionDto, type ProfileDto } from '@oliveira/schemas';
import { EditRecordButton } from '@/components/fsm/record-actions';
import { IconTile, ReadOnlyField, RecordHeader, SectionCard } from '@/components/fsm/record-layout';
import { Pill } from '@/components/fsm/status-pill';
import { PermissionMatrix } from '@/components/profiles/profile-form-fields';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';

/** An FSM access profile: what it allows, as marks — nothing here can be changed. */
export function FsmProfileRecord({
  profile,
  permissions,
}: {
  profile: ProfileDto;
  permissions: PermissionDto[];
}) {
  const t = useT();
  const granted = profile.permissions.map((permission) => permission.id);

  return (
    <div className="flex flex-col gap-5" data-testid="profile-record">
      <RecordHeader
        testId="profile-header"
        tile={<IconTile icon={KeyRound} size="lg" />}
        overline={
          <>
            {t('fsmUi.profile.overline')}
            {' · '}
            <span className="font-mono tracking-normal">{profile.id}</span>
          </>
        }
        title={profile.name}
        titleTestId="profile-record-title"
        chips={
          <>
            <Pill tone="open">
              {t('fsmUi.profile.granted', {
                count: granted.length,
                total: permissions.length,
              })}
            </Pill>
            {profile.isSystem ? (
              <span className="text-[13px] text-text-2">
                {t('accessControl.profiles.form.systemNote')}
              </span>
            ) : null}
          </>
        }
        actions={
          <EditRecordButton
            href={ROUTES.fsm.profiles.edit(profile.id)}
            testId="profile-record-button-edit"
          />
        }
      />
      <div className="flex flex-col gap-4">
        <SectionCard
          icon={IdCard}
          title={t('fsmUi.profile.identification')}
          description={t('accessControl.profiles.form.infoBody', { product: PRODUCT_LABELS.FSM })}
        >
          <ReadOnlyField
            label={t('accessControl.profiles.form.name')}
            value={profile.name}
            span="col-span-12 md:col-span-5"
          />
          <ReadOnlyField
            label={t('accessControl.profiles.form.description')}
            value={profile.description}
            span="col-span-12 md:col-span-7"
          />
        </SectionCard>
        <SectionCard
          icon={ShieldCheck}
          title={t('fsmUi.profile.permissions')}
          description={t('accessControl.profiles.form.permissionsNote', {
            product: PRODUCT_LABELS.FSM,
          })}
        >
          <div className="col-span-12">
            <PermissionMatrix permissions={permissions} selected={granted} isSplit />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
