'use client';

import { Check, X } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import {
  PRODUCT_LABELS,
  type PermissionDto,
  type Product,
  type ProfileWriteInput,
} from '@oliveira/schemas';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useT } from '@/lib/i18n/provider';
import type { MessageKey } from '@/lib/i18n/translate';
import { cn } from '@/lib/utils';

interface ProfileFormFieldsProps {
  /** Whose profile this is: the matrix shows that product's catalog only. */
  product: Product;
  permissions: PermissionDto[];
  disabled?: boolean;
  /** The profile's number, read-only — omitted while it is being created, when it doesn't exist yet. */
  code?: number | undefined;
}

/** The four actions a screen's row can grant, in the order the matrix reads them. */
const MATRIX_ACTIONS = ['view', 'create', 'edit', 'delete'] as const;

type MatrixAction = (typeof MATRIX_ACTIONS)[number];

const ACTION_LABEL: Record<MatrixAction, MessageKey> = {
  view: 'accessControl.profiles.form.actions.view',
  create: 'accessControl.profiles.form.actions.create',
  edit: 'accessControl.profiles.form.actions.edit',
  delete: 'accessControl.profiles.form.actions.delete',
};

const GROUP_LABEL = {
  operations: 'accessControl.profiles.form.groups.operations',
  records: 'accessControl.profiles.form.groups.records',
  settings: 'accessControl.profiles.form.groups.settings',
  access: 'accessControl.profiles.form.groups.access',
  other: 'accessControl.profiles.form.groups.other',
} as const;

type MatrixGroup = keyof typeof GROUP_LABEL;

/**
 * Which sidebar module a resource's screen lives under, so the matrix groups
 * like the menu does — each product has its own resources, never mixed.
 */
const RESOURCE_GROUP: Record<string, MatrixGroup> = {
  person: 'records',
  profile: 'access',
  'work-order': 'operations',
  customer: 'records',
  equipment: 'records',
  'catalog-item': 'records',
  branch: 'settings',
  // The FSM's Overview (`dashboard:view`) sits with the operations in its sidebar.
  dashboard: 'operations',
};

const RESOURCE_LABEL: Record<string, MessageKey> = {
  person: 'accessControl.profiles.form.resources.person',
  profile: 'accessControl.profiles.form.resources.profile',
  'work-order': 'accessControl.profiles.form.resources.workOrder',
  customer: 'accessControl.profiles.form.resources.customer',
  equipment: 'accessControl.profiles.form.resources.equipment',
  'catalog-item': 'accessControl.profiles.form.resources.catalogItem',
  branch: 'accessControl.profiles.form.resources.branch',
  dashboard: 'accessControl.profiles.form.resources.dashboard',
};

/** `resource:action` → the catalogue key of a permission's name; one the app doesn't know keeps the API's label. */
const PERMISSION_LABEL: Record<string, MessageKey> = {
  'profile:manage': 'accessControl.profiles.form.permissionLabels.profileManage',
  'work-order-type:manage': 'accessControl.profiles.form.permissionLabels.workOrderTypeManage',
  'work-order:assign': 'accessControl.profiles.form.permissionLabels.workOrderAssign',
  'work-order:change-status': 'accessControl.profiles.form.permissionLabels.workOrderChangeStatus',
  'work-order:execute': 'accessControl.profiles.form.permissionLabels.workOrderExecute',
  'dashboard:view': 'accessControl.profiles.form.permissionLabels.dashboardView',
};

function isMatrixAction(action: string): action is MatrixAction {
  return (MATRIX_ACTIONS as readonly string[]).includes(action);
}

/**
 * The permissions, laid out the way the design draws them (S16): a **screen ×
 * action** matrix — View, Create, Edit, Delete — grouped like the sidebar
 * (Records, Access). The catalogue (`PERMISSION_CATALOG`) is sealed and the API
 * serves it, so the matrix is built from the live list: a resource with a
 * `person:view` appears as a row, and a screen is added the day it has a
 * permission. A permission that isn't one of those four actions — `profile:manage`
 * says who may edit profiles at all — doesn't fit a cell and is listed below the
 * matrix on its own, rather than being squeezed under a column it doesn't mean.
 */
function PermissionsField({ product, permissions, disabled = false }: ProfileFormFieldsProps) {
  const t = useT();
  const form = useFormContext<ProfileWriteInput>();

  return (
    <FormField
      control={form.control}
      name="permissionIds"
      render={({ field }) => (
        <FormItem>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <FormLabel data-testid="profile-form-label-permissions" className="text-lg">
              {t('accessControl.profiles.form.permissions')}
            </FormLabel>
            <p className="text-[13px] text-text-3">
              {t('accessControl.profiles.form.permissionsNote', {
                product: PRODUCT_LABELS[product],
              })}
            </p>
          </div>
          <PermissionMatrix
            permissions={permissions}
            selected={field.value}
            onChange={field.onChange}
            disabled={disabled}
          />
          <FormMessage data-testid="profile-form-error-permissions" />
        </FormItem>
      )}
    />
  );
}

/**
 * The matrix itself, controlled: checkboxes with `onChange`, and without it
 * marks — a view has no controls, not even disabled ones.
 */
export function PermissionMatrix({
  permissions,
  selected,
  onChange,
  disabled = false,
  isSplit = false,
}: {
  permissions: PermissionDto[];
  selected: number[];
  onChange?: (ids: number[]) => void;
  disabled?: boolean;
  /**
   * Oliveira FSM: the special permissions beside the matrix on a wide screen,
   * and on a phone narrow columns that fit instead of a sideways scroll.
   */
  isSplit?: boolean;
}) {
  const t = useT();
  const compact = isSplit && 'max-sm:w-12 max-sm:px-0.5 max-sm:text-[11px]';

  const byResource = new Map<string, PermissionDto[]>();

  for (const permission of permissions) {
    byResource.set(permission.resource, [
      ...(byResource.get(permission.resource) ?? []),
      permission,
    ]);
  }

  const matrixResources = [...byResource.entries()].filter(([, entries]) =>
    entries.some((entry) => isMatrixAction(entry.action)),
  );
  const special = permissions.filter((permission) => !isMatrixAction(permission.action));

  const groups = (['operations', 'records', 'settings', 'access', 'other'] as const)
    .map((group) => ({
      group,
      rows: matrixResources.filter(([resource]) => (RESOURCE_GROUP[resource] ?? 'other') === group),
    }))
    .filter(({ rows }) => rows.length > 0);

  function toggle(permission: PermissionDto, checked: boolean) {
    onChange?.(
      checked ? [...selected, permission.id] : selected.filter((id) => id !== permission.id),
    );
  }

  return (
    <div
      className={
        isSplit ? 'grid gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : 'contents'
      }
    >
      {/* On a phone the four action columns don't fit: the matrix scrolls sideways
                inside its frame instead of being cut. */}
      <div
        className={cn(
          'rounded-xl border border-border',
          isSplit ? 'min-w-0 overflow-hidden' : 'overflow-x-auto',
        )}
      >
        <Table
          className={isSplit ? undefined : 'min-w-[30rem]'}
          data-testid="profile-form-permission-matrix"
        >
          <TableHeader>
            <TableRow className="h-10 hover:bg-transparent">
              <TableHead>{t('accessControl.profiles.form.screen')}</TableHead>
              {MATRIX_ACTIONS.map((action) => (
                <TableHead key={action} className={cn('w-24 text-center', compact)}>
                  {t(ACTION_LABEL[action])}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map(({ group, rows }) => (
              <GroupRows key={group} label={t(GROUP_LABEL[group])}>
                {rows.map(([resource, entries]) => {
                  const screen = RESOURCE_LABEL[resource] ? t(RESOURCE_LABEL[resource]) : resource;

                  return (
                    <TableRow key={resource}>
                      <TableCell
                        className={cn(
                          'pl-6 font-medium text-foreground',
                          isSplit && 'whitespace-normal max-sm:pl-3',
                        )}
                      >
                        {screen}
                      </TableCell>
                      {MATRIX_ACTIONS.map((action) => {
                        const permission = entries.find((entry) => entry.action === action);

                        return (
                          <TableCell key={action} className={cn('text-center', compact)}>
                            {permission && !onChange ? (
                              <PermissionMark
                                isGranted={selected.includes(permission.id)}
                                testId={`profile-record-permission-${permission.resource}-${permission.action}`}
                              />
                            ) : permission ? (
                              <Checkbox
                                className={cn(isSplit && 'mx-auto')}
                                checked={selected.includes(permission.id)}
                                disabled={disabled}
                                aria-label={t('accessControl.profiles.form.selectColumn', {
                                  action: t(ACTION_LABEL[action]),
                                  screen,
                                })}
                                data-testid={`profile-form-checkbox-permission-${permission.resource}-${permission.action}`}
                                onCheckedChange={(checked) => toggle(permission, checked === true)}
                              />
                            ) : (
                              <span aria-hidden="true" className="text-text-disabled">
                                —
                              </span>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })}
              </GroupRows>
            ))}
          </TableBody>
        </Table>
      </div>

      {special.length > 0 ? (
        <div className={isSplit ? 'min-w-0' : 'mt-6'}>
          <h3 className="mb-2 text-base">{t('accessControl.profiles.form.special')}</h3>
          <div className="flex flex-col gap-1">
            {special.map((permission) => {
              const key = `${permission.resource}:${permission.action}`;

              const name = PERMISSION_LABEL[key]
                ? t(PERMISSION_LABEL[key])
                : (permission.label ?? key);

              if (!onChange) {
                return (
                  <span key={permission.id} className="flex items-center gap-2.5 py-1 text-sm">
                    <PermissionMark
                      isGranted={selected.includes(permission.id)}
                      testId={`profile-record-permission-${permission.resource}-${permission.action}`}
                    />
                    {name}
                  </span>
                );
              }

              return (
                <label
                  key={permission.id}
                  className="flex w-fit cursor-pointer items-center gap-2.5 py-1 text-sm text-foreground"
                >
                  <Checkbox
                    checked={selected.includes(permission.id)}
                    disabled={disabled}
                    data-testid={`profile-form-checkbox-permission-${permission.resource}-${permission.action}`}
                    onCheckedChange={(checked) => toggle(permission, checked === true)}
                  />
                  {name}
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PermissionMark({ isGranted, testId }: { isGranted: boolean; testId: string }) {
  const t = useT();
  const Icon = isGranted ? Check : X;

  return (
    <span className="inline-flex align-middle" data-testid={testId} data-granted={isGranted}>
      <Icon
        aria-hidden="true"
        className={cn(isGranted ? 'size-[18px] text-success' : 'size-4 text-text-muted')}
      />
      <span className="sr-only">
        {t(isGranted ? 'fsmUi.profile.allowed' : 'fsmUi.profile.notAllowed')}
      </span>
    </span>
  );
}

/** A mono overline row naming a group of screens, then the rows of that group. */
function GroupRows({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <TableRow className="h-10 bg-surface hover:bg-surface">
        <TableCell colSpan={5} className="olv-overline text-text-3">
          {label}
        </TableCell>
      </TableRow>
      {children}
    </>
  );
}

/** The note that says what this form is *not*: product access is the Platform's, permissions are the product's. */
export function ProfileScopeNote({ product: area }: { product: Product }) {
  const t = useT();
  const product = PRODUCT_LABELS[area];

  return (
    <Alert variant="info" className="mb-5" data-testid="profile-form-scope-note">
      <AlertTitle>{t('accessControl.profiles.form.infoTitle', { product })}</AlertTitle>
      <AlertDescription>{t('accessControl.profiles.form.infoBody', { product })}</AlertDescription>
    </Alert>
  );
}

export function ProfileFormFields({
  product,
  permissions,
  disabled = false,
  code,
}: ProfileFormFieldsProps) {
  const t = useT();
  const form = useFormContext<ProfileWriteInput>();

  return (
    <div className="flex flex-col gap-8 px-6 py-7">
      <div className="grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <div className="grid gap-2">
          <FormLabel htmlFor="profile-form-input-code">
            {t('accessControl.profiles.form.code')}
          </FormLabel>
          <Input
            id="profile-form-input-code"
            readOnly
            tabIndex={-1}
            value={code === undefined ? t('accessControl.profiles.form.codeAuto') : String(code)}
            className="olv-data"
            data-testid="profile-form-input-code"
          />
        </div>

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem required>
              <FormLabel data-testid="profile-form-label-name">
                {t('accessControl.profiles.form.name')}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  disabled={disabled}
                  placeholder={t('accessControl.profiles.form.namePlaceholder')}
                  data-testid="profile-form-input-name"
                />
              </FormControl>
              <FormMessage data-testid="profile-form-error-name" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel data-testid="profile-form-label-description">
                {t('accessControl.profiles.form.description')}
              </FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value ?? ''}
                  rows={2}
                  disabled={disabled}
                  placeholder={t('accessControl.profiles.form.descriptionPlaceholder')}
                  data-testid="profile-form-input-description"
                />
              </FormControl>
              <FormMessage data-testid="profile-form-error-description" />
            </FormItem>
          )}
        />
      </div>

      <PermissionsField product={product} permissions={permissions} disabled={disabled} />
    </div>
  );
}
