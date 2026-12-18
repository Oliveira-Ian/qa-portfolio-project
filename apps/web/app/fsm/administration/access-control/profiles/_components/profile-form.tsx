'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { IdCard, KeyRound, ShieldCheck } from 'lucide-react';
import type { Resolver } from 'react-hook-form';
import {
  PRODUCT_LABELS,
  profileWriteSchema,
  type PermissionDto,
  type ProfileDto,
  type ProfileWriteInput,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { TextField } from '@/components/fsm/form-fields';
import { RecordEditor } from '@/components/fsm/record-editor';
import { SectionCard } from '@/components/fsm/record-layout';
import { PermissionMatrix } from '@/components/profiles/profile-form-fields';
import { FormField, FormItem, FormMessage } from '@/components/ui/form';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveProfileAction } from '../_actions/profile-actions';

const routes = ROUTES.fsm.profiles;
const EMPTY_VALUES: ProfileWriteInput = { name: '', description: '', permissionIds: [] };

/** Creating and editing an FSM access profile: its name, then what it allows. */
export function FsmProfileForm({
  profile,
  permissions,
}: {
  profile?: ProfileDto;
  permissions: PermissionDto[];
}) {
  const t = useT();
  const { form, isPending, onSubmit } = useEntityForm<ProfileWriteInput>(
    // `permissionIds` has a schema-level `.default([])` — see `ProfileForm`, the ERP's.
    zodResolver(profileWriteSchema) as Resolver<ProfileWriteInput, unknown, ProfileWriteInput>,
    profile
      ? {
          name: profile.name,
          description: profile.description,
          permissionIds: profile.permissions.map((permission) => permission.id),
        }
      : EMPTY_VALUES,
    (values) => saveProfileAction(values, profile?.id),
    {
      message: t(profile ? 'accessControl.profiles.updated' : 'accessControl.profiles.created'),
      href: (id) => (id ? routes.view(Number(id)) : routes.list),
    },
  );
  const name = form.watch('name');

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="profile-form"
      isNew={!profile}
      icon={KeyRound}
      overline={t(profile ? 'fsmUi.profile.editing' : 'fsmUi.record.creating')}
      title={name || profile?.name || t('accessControl.profiles.form.newTitle')}
      cancelHref={profile ? routes.view(profile.id) : routes.list}
      {...(profile?.isSystem ? { hint: t('accessControl.profiles.form.systemNote') } : {})}
    >
      <SectionCard
        icon={IdCard}
        title={t('fsmUi.profile.identification')}
        description={t('accessControl.profiles.form.infoBody', { product: PRODUCT_LABELS.FSM })}
      >
        <TextField<ProfileWriteInput>
          name="name"
          label={t('accessControl.profiles.form.name')}
          placeholder={t('accessControl.profiles.form.namePlaceholder')}
          required
          span="col-span-12 md:col-span-5"
          testId="profile-form-input-name"
        />
        <TextField<ProfileWriteInput>
          name="description"
          label={t('accessControl.profiles.form.description')}
          placeholder={t('accessControl.profiles.form.descriptionPlaceholder')}
          span="col-span-12 md:col-span-7"
          testId="profile-form-input-description"
        />
      </SectionCard>
      <SectionCard
        icon={ShieldCheck}
        title={t('fsmUi.profile.permissions')}
        description={t('accessControl.profiles.form.permissionsNote', {
          product: PRODUCT_LABELS.FSM,
        })}
      >
        <FormField
          control={form.control}
          name="permissionIds"
          render={({ field }) => (
            <FormItem className="col-span-12">
              <PermissionMatrix
                permissions={permissions}
                selected={field.value}
                onChange={field.onChange}
                isSplit
              />
              <FormMessage data-testid="profile-form-error-permissions" />
            </FormItem>
          )}
        />
      </SectionCard>
    </RecordEditor>
  );
}
