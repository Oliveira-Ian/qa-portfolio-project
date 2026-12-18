'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ListChecks, SlidersHorizontal, Tags } from 'lucide-react';
import {
  WORK_ORDER_PRIORITIES,
  emptyWorkOrderTypeFormValues,
  workOrderTypeToFormValues,
  workOrderTypeWriteSchema,
  type WorkOrderTypeDto,
  type WorkOrderTypeFormValues,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import {
  ActiveField,
  RecordField,
  SelectField,
  TextField,
  TextareaField,
} from '@/components/fsm/form-fields';
import { RuleField, Segmented } from '@/components/fsm/option-card';
import { RecordEditor } from '@/components/fsm/record-editor';
import { SectionCard } from '@/components/fsm/record-layout';
import { PriorityBadge } from '@/components/fsm/work-order-badges';
import { Input } from '@/components/ui/input';
import { formatDuration } from '@/lib/fsm-format';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveWorkOrderTypeAction } from '../_actions/work-order-type-actions';
import { WORK_ORDER_TYPE_RULES } from './work-order-type-rules';

interface WorkOrderTypeFormProps {
  type?: WorkOrderTypeDto;
  /** The checklists to choose from: the active ones, and the type's own. */
  checklists: { id: string; name: string }[];
}

const routes = ROUTES.fsm.workOrderTypes;

/** Creating and editing a work order type (board FSM-10). */
export function WorkOrderTypeForm({ type, checklists }: WorkOrderTypeFormProps) {
  const t = useT();
  const { form, isPending, onSubmit } = useEntityForm<WorkOrderTypeFormValues>(
    zodResolver(workOrderTypeWriteSchema),
    type ? workOrderTypeToFormValues(type) : emptyWorkOrderTypeFormValues,
    (values) => saveWorkOrderTypeAction(values, type?.id),
    {
      message: t(type ? 'fsm.workOrderTypes.form.updated' : 'fsm.workOrderTypes.form.created'),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const name = form.watch('name');

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="work-order-type-form"
      isNew={!type}
      icon={Tags}
      overline={t(type ? 'fsmUi.workOrderType.editing' : 'fsmUi.record.creating')}
      title={name || type?.name || t('fsm.workOrderTypes.form.newTitle')}
      cancelHref={type ? routes.view(type.id) : routes.list}
      {...(type && type.workOrderCount > 0
        ? { hint: t('fsmUi.workOrderType.usedBy', { count: type.workOrderCount }) }
        : {})}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          icon={Tags}
          title={t('fsm.workOrderTypes.form.section.title')}
          description={t('fsm.workOrderTypes.form.section.body')}
        >
          <TextField<WorkOrderTypeFormValues>
            name="name"
            label={t('fsm.workOrderTypes.form.fields.name')}
            required
            span="col-span-12 sm:col-span-8"
            testId="work-order-type-form-input-name"
          />
          <ActiveField<WorkOrderTypeFormValues>
            name="active"
            span="col-span-12 sm:col-span-4"
            testId="work-order-type-form-checkbox-active"
          />
          <TextareaField<WorkOrderTypeFormValues>
            name="description"
            label={t('fsm.workOrderTypes.form.fields.description')}
            span="col-span-12"
            rows={4}
            testId="work-order-type-form-input-description"
          />
        </SectionCard>

        <SectionCard
          icon={SlidersHorizontal}
          title={t('fsmUi.workOrderType.defaults')}
          description={t('fsmUi.workOrderType.defaultsBody')}
        >
          <RecordField<WorkOrderTypeFormValues>
            name="defaultPriority"
            label={t('fsmUi.workOrderType.priority')}
            span="col-span-12"
            testId="work-order-type-form-priority"
          >
            {(field) => (
              <Segmented
                label={t('fsmUi.workOrderType.priority')}
                value={String(field.value)}
                onChange={field.onChange}
                className="grid-cols-3 sm:grid-cols-5"
                testId="work-order-type-form-priority"
                options={[
                  {
                    value: '',
                    content: (
                      <span className="truncate text-[13px] text-text-2">
                        {t('fsmUi.workOrderType.none')}
                      </span>
                    ),
                    testId: 'work-order-type-form-priority-none',
                  },
                  ...WORK_ORDER_PRIORITIES.map((priority) => ({
                    value: priority,
                    content: <PriorityBadge priority={priority} className="truncate" />,
                    testId: `work-order-type-form-priority-${priority.toLowerCase()}`,
                  })),
                ]}
              />
            )}
          </RecordField>
          <SelectField<WorkOrderTypeFormValues>
            name="estimatedMinutes"
            label={t('fsmUi.workOrderType.duration')}
            options={[
              { value: '', label: t('fsmUi.workOrderType.noDuration') },
              ...[30, 60, 90, 120, 180, 240, 300, 360, 480].map((minutes) => ({
                value: String(minutes),
                label: formatDuration(minutes, t),
              })),
            ]}
            span="col-span-12 sm:col-span-6"
            testId="work-order-type-form-duration"
          />
          <RecordField<WorkOrderTypeFormValues>
            name="slaHours"
            label={t('fsmUi.workOrderType.sla')}
            help={t('fsmUi.workOrderType.slaSuffix')}
            span="col-span-12 sm:col-span-6"
            testId="work-order-type-form-input-sla"
          >
            {(field) => (
              <Input
                {...field}
                value={String(field.value)}
                inputMode="numeric"
                autoComplete="off"
                className="tabular"
                placeholder={t('fsmUi.workOrderType.slaPlaceholder')}
                data-testid="work-order-type-form-input-sla"
              />
            )}
          </RecordField>
          <SelectField<WorkOrderTypeFormValues>
            name="checklistTemplateId"
            label={t('fsmProof.workOrderType.checklist')}
            help={t('fsmProof.workOrderType.checklistHint')}
            options={[
              { value: '', label: t('fsmProof.workOrderType.noChecklist') },
              ...checklists.map(({ id, name: label }) => ({ value: id, label })),
            ]}
            span="col-span-12"
            testId="work-order-type-form-checklist"
          />
        </SectionCard>
      </div>

      <SectionCard
        icon={ListChecks}
        title={t('fsmUi.workOrderType.rules')}
        description={t('fsmUi.workOrderType.rulesBody')}
      >
        {WORK_ORDER_TYPE_RULES.map((rule) => (
          <RuleField<WorkOrderTypeFormValues>
            key={rule.name}
            name={rule.name}
            title={t(rule.titleKey)}
            description={t(rule.bodyKey)}
            testId={`work-order-type-form-checkbox-${rule.name}`}
          />
        ))}
      </SectionCard>
    </RecordEditor>
  );
}
