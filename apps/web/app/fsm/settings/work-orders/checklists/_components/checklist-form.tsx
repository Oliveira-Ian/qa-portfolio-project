'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ClipboardCheck } from 'lucide-react';
import {
  checklistTemplateToFormValues,
  checklistTemplateWriteSchema,
  emptyChecklistTemplateFormValues,
  type ChecklistTemplateDto,
  type ChecklistTemplateFormValues,
} from '@oliveira/schemas';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { ActiveField, TextField, TextareaField } from '@/components/fsm/form-fields';
import { RecordEditor } from '@/components/fsm/record-editor';
import { SectionCard } from '@/components/fsm/record-layout';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveChecklistAction } from '../_actions/checklist-actions';
import { ChecklistItemsField } from './checklist-items-field';

const routes = ROUTES.fsm.checklists;

/** Creating and editing a checklist: what it is, then its items in order. */
export function ChecklistForm({ checklist }: { checklist?: ChecklistTemplateDto }) {
  const t = useT();
  const { form, isPending, onSubmit } = useEntityForm<ChecklistTemplateFormValues>(
    zodResolver(checklistTemplateWriteSchema),
    checklist ? checklistTemplateToFormValues(checklist) : emptyChecklistTemplateFormValues,
    (values) => saveChecklistAction(values, checklist?.id),
    {
      message: t(
        checklist ? 'fsmProof.checklists.form.updated' : 'fsmProof.checklists.form.created',
      ),
      href: (id) => (id ? routes.view(id) : routes.list),
    },
  );
  const name = form.watch('name');

  return (
    <RecordEditor
      form={form}
      onSubmit={onSubmit}
      isPending={isPending}
      testId="checklist-form"
      isNew={!checklist}
      icon={ClipboardCheck}
      overline={t(checklist ? 'fsmUi.checklist.editing' : 'fsmUi.record.creating')}
      title={name || checklist?.name || t('fsmProof.checklists.form.newTitle')}
      cancelHref={checklist ? routes.view(checklist.id) : routes.list}
      {...(checklist && checklist.types.length > 0
        ? {
            hint: t('fsmProof.checklists.form.usedBy', {
              types: checklist.types.map((type) => type.name).join(', '),
            }),
          }
        : {})}
    >
      <SectionCard
        icon={ClipboardCheck}
        title={t('fsmProof.checklists.form.section')}
        description={t('fsmProof.checklists.form.sectionBody')}
      >
        <TextField<ChecklistTemplateFormValues>
          name="name"
          label={t('fsmProof.checklists.form.name')}
          required
          span="col-span-12 md:col-span-9"
          testId="checklist-form-input-name"
        />
        <ActiveField<ChecklistTemplateFormValues>
          name="active"
          testId="checklist-form-checkbox-active"
        />
        <TextareaField<ChecklistTemplateFormValues>
          name="description"
          label={t('fsmProof.checklists.form.description')}
          rows={2}
          span="col-span-12"
          testId="checklist-form-input-description"
        />
      </SectionCard>
      <ChecklistItemsField isNew={!checklist} />
    </RecordEditor>
  );
}
