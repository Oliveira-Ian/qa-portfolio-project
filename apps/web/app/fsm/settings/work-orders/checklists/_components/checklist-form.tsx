'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  checklistTemplateToFormValues,
  checklistTemplateWriteSchema,
  emptyChecklistTemplateFormValues,
  type ChecklistTemplateDto,
  type ChecklistTemplateFormValues,
} from '@oliveira/schemas';
import { FormSection } from '@/components/forms/form-section';
import { RecordForm, SectionBlock, type RecordFormMode } from '@/components/forms/record-form';
import { useEntityForm } from '@/components/forms/use-entity-form';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { saveChecklistAction } from '../_actions/checklist-actions';
import { ChecklistItemsField } from './checklist-items-field';

interface ChecklistFormProps {
  mode: RecordFormMode;
  checklist?: ChecklistTemplateDto;
}

const routes = ROUTES.fsm.checklists;

/** A checklist in its three modes — new, view and edit share the same fields. */
export function ChecklistForm({ mode, checklist }: ChecklistFormProps) {
  const t = useT();
  const disabled = mode === 'view';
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

  return (
    <div className="max-w-[920px]">
      <RecordForm
        mode={mode}
        form={form}
        onSubmit={onSubmit}
        isPending={isPending}
        testIdPrefix="checklist-form"
        title={checklist?.name ?? t('fsmProof.checklists.form.newTitle')}
        {...(checklist ? {} : { description: t('fsmProof.checklists.form.newDescription') })}
        saveLabel={t('fsmProof.checklists.form.save')}
        cancelHref={checklist && mode === 'edit' ? routes.view(checklist.id) : routes.list}
        {...(checklist ? { editHref: routes.edit(checklist.id) } : {})}
      >
        <SectionBlock>
          <FormSection
            title={t('fsmProof.checklists.form.section')}
            description={t('fsmProof.checklists.form.sectionBody')}
          >
            <div className="grid gap-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>{t('fsmProof.checklists.form.name')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        disabled={disabled}
                        autoComplete="off"
                        data-testid="checklist-form-input-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fsmProof.checklists.form.description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        rows={2}
                        disabled={disabled}
                        data-testid="checklist-form-input-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem>
                    <label className="flex w-fit cursor-pointer items-center gap-2.5 py-1 text-sm text-foreground">
                      <Checkbox
                        checked={field.value}
                        disabled={disabled}
                        data-testid="checklist-form-checkbox-active"
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                      />
                      {t('fsmProof.checklists.form.active')}
                    </label>
                  </FormItem>
                )}
              />
              {checklist ? (
                <p className="m-0 text-[12.5px] text-text-3">
                  {checklist.types.length > 0
                    ? t('fsmProof.checklists.form.usedBy', {
                        types: checklist.types.map((type) => type.name).join(', '),
                      })
                    : t('fsmProof.checklists.form.unused')}
                </p>
              ) : null}
            </div>
          </FormSection>
        </SectionBlock>
        <SectionBlock>
          <FormSection
            title={t('fsmProof.checklists.form.items')}
            description={t('fsmProof.checklists.form.itemsBody')}
          >
            <ChecklistItemsField disabled={disabled} />
          </FormSection>
        </SectionBlock>
      </RecordForm>
    </div>
  );
}
