'use client';

import { useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import {
  CONDITION_VALUES,
  YES_NO_VALUES,
  checklistProgress,
  isNonConforming,
  isOutOfRange,
  type ChecklistAnswerInput,
  type PhotoDto,
  type WorkOrderChecklistItemDto,
  type WorkOrderDto,
} from '@oliveira/schemas';
import { PhotoGrid } from '@/components/fsm/photo-grid';
import { PhotoUploadButton } from '@/components/fsm/photo-upload-button';
import { FsmCard } from '@/components/fsm/record-layout';
import { Pill } from '@/components/fsm/status-pill';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ActionResult } from '@/lib/actions';
import { formatAnswer, formatRange } from '@/lib/fsm-checklist';
import { formatShortDateTime } from '@/lib/fsm-format';
import { useLocale, useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { cn } from '@/lib/utils';

export interface ChecklistChoice {
  id: string;
  name: string;
}

interface WorkOrderChecklistProps {
  workOrder: WorkOrderDto;
  /** In progress or on hold, by its technician or whoever edits work orders. */
  canRecord: boolean;
  /** The checklists to choose from; `null` when the caller cannot change it. */
  choices: ChecklistChoice[] | null;
  isPending: boolean;
  onChoose: (templateId: string) => void;
  /** Resolves to whether the answer was kept. */
  onAnswer: (itemId: string, answer: ChecklistAnswerInput) => Promise<boolean>;
  onAddPhoto: (itemId: string, data: FormData) => Promise<ActionResult>;
  onRemovePhoto: (photo: PhotoDto) => void;
}

/**
 * The Checklist tab: each item answered in place and saved at once, so a
 * technician loses nothing when the phone goes to the pocket. What is out of
 * the expected range or not OK is flagged, never refused.
 */
export function WorkOrderChecklist({
  workOrder,
  canRecord,
  choices,
  isPending,
  onChoose,
  onAnswer,
  onAddPhoto,
  onRemovePhoto,
}: WorkOrderChecklistProps) {
  const t = useT();
  const { checklist, photos } = workOrder;
  const progress = checklistProgress(checklist?.items ?? [], photos);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {choices && progress.answered === 0 ? (
        <ChecklistPicker
          key={checklist?.name ?? ''}
          choices={choices}
          current={choices.find((choice) => choice.name === checklist?.name)?.id ?? ''}
          isPending={isPending}
          onChoose={onChoose}
        />
      ) : null}

      {checklist ? (
        <FsmCard
          title={checklist.name}
          description={
            canRecord || progress.answered > 0
              ? t('fsmProof.checklist.progress', progress)
              : t('fsmProof.checklist.notStarted')
          }
          action={
            progress.nonConforming > 0 ? (
              <Pill tone="critical" data-testid="checklist-nonconforming">
                {t('fsmProof.checklist.nonConforming', { count: progress.nonConforming })}
              </Pill>
            ) : undefined
          }
          testId="work-order-checklist"
        >
          <div
            role="progressbar"
            aria-label={checklist.name}
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.answered}
            className="mb-1 h-1.5 overflow-hidden rounded-full bg-divider"
          >
            <div
              className="h-full rounded-full bg-fsm-completed"
              style={{ width: `${(progress.answered / Math.max(1, progress.total)) * 100}%` }}
            />
          </div>
          <ol className="m-0 list-none divide-y divide-divider p-0">
            {checklist.items.map((item, index) => (
              <ChecklistItem
                key={item.id}
                number={index + 1}
                item={item}
                photos={photos.filter((photo) => photo.checklistItemId === item.id)}
                workOrderId={workOrder.id}
                canRecord={canRecord}
                isPending={isPending}
                onAnswer={(answer) => onAnswer(item.id, answer)}
                onAddPhoto={(data) => onAddPhoto(item.id, data)}
                onRemovePhoto={onRemovePhoto}
              />
            ))}
          </ol>
        </FsmCard>
      ) : (
        <FsmCard testId="work-order-checklist">
          <p className="m-0 py-4 text-center text-[13.5px] text-text-3">
            <b className="block text-sm font-semibold text-foreground">
              {t('fsmProof.checklist.none')}
            </b>
            {t('fsmProof.checklist.noneBody')}
          </p>
        </FsmCard>
      )}
    </div>
  );
}

function ChecklistPicker({
  choices,
  current,
  isPending,
  onChoose,
}: {
  choices: ChecklistChoice[];
  current: string;
  isPending: boolean;
  onChoose: (templateId: string) => void;
}) {
  const t = useT();
  const [templateId, setTemplateId] = useState(current);

  return (
    <FsmCard
      title={t('fsmProof.checklist.change')}
      description={t('fsmProof.checklist.changeBody')}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Combobox
          className="max-w-md min-w-0 flex-1"
          aria-label={t('fsmProof.checklist.change')}
          options={[
            { value: '', label: t('fsmProof.checklist.noTemplate') },
            ...choices.map((choice) => ({ value: choice.id, label: choice.name })),
          ]}
          value={templateId}
          onChange={setTemplateId}
          data-testid="checklist-picker"
        />
        <Button
          type="button"
          variant="confirm"
          disabled={isPending || templateId === current}
          onClick={() => onChoose(templateId)}
          data-testid="checklist-apply"
        >
          {t('fsmProof.checklist.apply')}
        </Button>
      </div>
    </FsmCard>
  );
}

interface ChecklistItemProps {
  number: number;
  item: WorkOrderChecklistItemDto;
  photos: PhotoDto[];
  workOrderId: string;
  canRecord: boolean;
  isPending: boolean;
  onAnswer: (answer: ChecklistAnswerInput) => Promise<boolean>;
  onAddPhoto: (data: FormData) => Promise<ActionResult>;
  onRemovePhoto: (photo: PhotoDto) => void;
}

function ChecklistItem({
  number,
  item,
  photos,
  workOrderId,
  canRecord,
  isPending,
  onAnswer,
  onAddPhoto,
  onRemovePhoto,
}: ChecklistItemProps) {
  const t = useT();
  const locale = useLocale();
  // What was typed or picked, until the server has it.
  const [value, setValue] = useState(item.value ?? '');
  const [note, setNote] = useState(item.note ?? '');
  const [isNoteOpen, setIsNoteOpen] = useState(item.note !== null);
  const labelId = `checklist-item-${item.id}`;
  const range = formatRange(item, t, locale);
  const needsPhoto =
    photos.length === 0 &&
    (item.type === 'PHOTO' ? item.required : item.requiresPhoto && value !== 'NA');

  async function save(answer: ChecklistAnswerInput) {
    if (answer.value === (item.value ?? '') && answer.note === (item.note ?? '')) {
      return;
    }
    if (!(await onAnswer(answer))) {
      setValue(item.value ?? '');
      setNote(item.note ?? '');
    }
  }

  function handlePick(next: string) {
    // Picking the answer again takes it back.
    const picked = next === value ? '' : next;
    setValue(picked);
    void save({ value: picked, note: note.trim() });
  }

  const options =
    item.type === 'CONDITION' || item.type === 'YES_NO'
      ? (item.type === 'CONDITION' ? CONDITION_VALUES : YES_NO_VALUES).map((option) => ({
          value: option as string,
          label: t(`fsmProof.checklist.values.${option}`),
        }))
      : item.options.map((option) => ({ value: option, label: option }));

  return (
    <li
      className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 py-4 last:pb-0"
      data-testid={`checklist-item-${number}`}
    >
      <span className="pt-0.5 text-right text-[13px] font-semibold text-text-3 tabular-nums">
        {number}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0 flex-1">
            <p id={labelId} className="m-0 text-sm font-semibold">
              {item.label}
              {item.required ? (
                <span className="ml-0.5 text-fsm-required" title={t('fsmProof.checklist.required')}>
                  *<span className="sr-only">{t('fsmProof.checklist.required')}</span>
                </span>
              ) : null}
            </p>
            {item.help ? (
              <p className="m-0 text-[12.5px] whitespace-pre-line text-text-3">{item.help}</p>
            ) : null}
            {range ? (
              <p className="m-0 text-[12.5px] text-text-3">
                {t('fsmProof.checklist.expected', { range })}
              </p>
            ) : null}
          </div>
          {isNonConforming(item) ? (
            <Pill tone="critical">
              {t(
                isOutOfRange(item)
                  ? 'fsmProof.checklist.outOfRange'
                  : 'fsmProof.checklist.attention',
              )}
            </Pill>
          ) : null}
        </div>

        {item.type === 'PHOTO' ? null : !canRecord ? (
          <p
            className={cn(
              'm-0 text-[14.5px] whitespace-pre-line',
              item.value === null ? 'text-text-muted' : 'font-medium',
            )}
            data-testid="checklist-answer"
          >
            {formatAnswer(item, t, locale) ?? t('fsmProof.checklist.unanswered')}
          </p>
        ) : item.type === 'NUMBER' ? (
          <div className="flex items-center gap-2">
            <Input
              inputMode="decimal"
              value={value}
              onChange={(event) => setValue(event.target.value.replace(',', '.'))}
              onBlur={() => void save({ value: value.trim(), note: note.trim() })}
              aria-labelledby={labelId}
              className="w-32 tabular-nums"
              data-testid="checklist-input"
            />
            {item.unit ? <span className="text-[13px] text-text-3">{item.unit}</span> : null}
          </div>
        ) : item.type === 'TEXT' ? (
          <Textarea
            rows={2}
            maxLength={2000}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => void save({ value: value.trim(), note: note.trim() })}
            aria-labelledby={labelId}
            data-testid="checklist-input"
          />
        ) : (
          <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-2">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={value === option.value}
                onClick={() => handlePick(option.value)}
                data-testid={`checklist-option-${option.value}`}
                className={cn(
                  'inline-flex min-h-10 min-w-16 items-center justify-center rounded-[10px] border border-border-button bg-surface px-4 text-sm font-medium text-text-2 transition-colors outline-none hover:bg-surface-hover focus-visible:ring-focus',
                  value === option.value &&
                    (option.value === 'NOT_OK' && item.type === 'CONDITION'
                      ? 'border-fsm-critical bg-fsm-critical-bg font-semibold text-fsm-critical-fg hover:bg-fsm-critical-bg'
                      : 'border-foreground bg-foreground font-semibold text-white hover:bg-foreground'),
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {photos.length > 0 ? (
          <PhotoGrid
            photos={photos}
            srcOf={(photo) => ROUTES.fsm.files.workOrderPhoto(workOrderId, photo.id)}
            disabled={isPending}
            {...(canRecord ? { onRemove: onRemovePhoto } : {})}
          />
        ) : null}

        {canRecord && isNoteOpen ? (
          <div className="grid gap-1.5">
            <Label htmlFor={`${labelId}-note`}>{t('fsmProof.checklist.note')}</Label>
            <Textarea
              id={`${labelId}-note`}
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              onBlur={() => void save({ value, note: note.trim() })}
              data-testid="checklist-note"
            />
          </div>
        ) : item.note ? (
          <p className="m-0 text-[13px] whitespace-pre-line text-text-2">{item.note}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          {canRecord ? (
            <PhotoUploadButton
              place={item.label}
              onUpload={onAddPhoto}
              testId={`checklist-photo-${number}`}
            />
          ) : null}
          {canRecord && needsPhoto ? (
            <span className="text-[12.5px] font-medium text-fsm-warning-fg">
              {t('fsmProof.checklist.needsPhoto')}
            </span>
          ) : null}
          {canRecord && !isNoteOpen ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsNoteOpen(true)}
              data-testid="checklist-note-open"
            >
              <MessageSquarePlus aria-hidden="true" />
              {t('fsmProof.checklist.addNote')}
            </Button>
          ) : null}
          {item.answeredBy && item.answeredAt ? (
            <span className="ml-auto text-[12px] text-text-3 tabular-nums">
              {t('fsmProof.checklist.answeredBy', {
                name: item.answeredBy,
                date: formatShortDateTime(item.answeredAt, locale),
              })}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}
