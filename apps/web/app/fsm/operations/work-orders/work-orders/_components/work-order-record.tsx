'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Camera,
  CheckCircle2,
  CirclePause,
  CirclePlay,
  ClipboardCheck,
  ClipboardList,
  FileText,
  History,
  LayoutGrid,
  ListTodo,
  Pencil,
  Wrench,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  allowedTransitions,
  completionBlockers,
  formatWorkOrderNumber,
  isFinalStatus,
  type CompletionBlocker,
  type PhotoDto,
  type WorkOrderDto,
  type WorkOrderItemDto,
  type WorkOrderStatus,
} from '@oliveira/schemas';
import { Hint, IconTile, RecordHeader, RecordTabs } from '@/components/fsm/record-layout';
import { Pill, WorkOrderStatusPill } from '@/components/fsm/status-pill';
import { PriorityBadge } from '@/components/fsm/work-order-badges';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/format';
import { dueSignal, formatShortDateTime } from '@/lib/fsm-format';
import { translateApiMessage } from '@/lib/i18n/api-messages';
import { useLocale, useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import {
  addWorkOrderItemAction,
  addWorkOrderNoteAction,
  addWorkOrderPhotoAction,
  answerChecklistItemAction,
  captionWorkOrderPhotoAction,
  changeWorkOrderChecklistAction,
  changeWorkOrderStatusAction,
  removeWorkOrderItemAction,
  removeWorkOrderPhotoAction,
  signWorkOrderAction,
} from '../_actions/work-order-actions';
import { WorkOrderAside } from './work-order-aside';
import { WorkOrderChecklist, type ChecklistChoice } from './work-order-checklist';
import { WorkOrderExecution } from './work-order-execution';
import { WorkOrderHistory } from './work-order-history';
import { WorkOrderLifecycle } from './work-order-lifecycle';
import { WorkOrderOverview } from './work-order-overview';
import { WorkOrderPhotos } from './work-order-photos';
import { WorkOrderSignature } from './work-order-signature';

export interface WorkOrderAbilities {
  canEdit: boolean;
  canChangeStatus: boolean;
  canExecute: boolean;
  /** The caller's membership — are they this work order's technician? */
  membershipId: string | null;
}

export type WorkOrderTab = 'overview' | 'execution' | 'checklist' | 'photos' | 'history';

/** Where each thing missing to complete the work order is done. */
const BLOCKER_TAB: Record<CompletionBlocker, WorkOrderTab> = {
  ANSWERS: 'checklist',
  ITEM_PHOTOS: 'checklist',
  PHOTO: 'photos',
  SIGNATURE: 'execution',
};

interface WorkOrderRecordProps {
  workOrder: WorkOrderDto;
  abilities: WorkOrderAbilities;
  tab: WorkOrderTab;
  /** The checklists this one may be given; `null` when the caller cannot change it. */
  checklistChoices: ChecklistChoice[] | null;
  /** The server's clock, so relative times read the same on the server and in the browser. */
  now: string;
}

type DialogKind = 'ON_HOLD' | 'CANCELLED' | 'COMPLETED';

/**
 * A work order and the work on it (boards FSM-05a/b/c): the header with the
 * status actions the caller may take now (`allowedTransitions` — the same rule
 * the API applies), its progress, and its tabs — Overview, Execution,
 * Checklist, Photos, History — beside the assignment panel. A technician runs
 * their own work orders from here; a manager follows and steers them.
 */
export function WorkOrderRecord({
  workOrder,
  abilities,
  tab,
  checklistChoices,
  now,
}: WorkOrderRecordProps) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [dialogText, setDialogText] = useState('');

  const isAssignee =
    abilities.membershipId !== null && abilities.membershipId === workOrder.assignee?.membershipId;
  const isExecutingAssignee = abilities.canExecute && isAssignee;
  const transitions = allowedTransitions(
    workOrder.status,
    { canChangeStatus: abilities.canChangeStatus, isExecutingAssignee },
    workOrder.assignee !== null,
  );
  const isFinal = isFinalStatus(workOrder.status);
  const canRecord =
    (workOrder.status === 'IN_PROGRESS' || workOrder.status === 'ON_HOLD') &&
    (abilities.canEdit || isExecutingAssignee);
  const canNote =
    !isFinal && (abilities.canEdit || abilities.canChangeStatus || isExecutingAssignee);
  const base = ROUTES.fsm.workOrders.view(workOrder.id);
  const blockers = completionBlockers({
    rules: workOrder.typeRules,
    checklist: workOrder.checklist?.items ?? [],
    photos: workOrder.photos,
    hasSignature: workOrder.signature !== null,
  });
  const due = dueSignal(workOrder.dueAt, now, isFinal, t, locale);
  const itemsTotal = workOrder.items.reduce(
    (sum, item) => sum + (item.unitPrice ? Number(item.unitPrice) * Number(item.quantity) : 0),
    0,
  );

  /** `success`: the toast, for what does not show its own result where it was done. */
  function run(work: () => Promise<{ success: boolean; message?: string }>, success?: string) {
    return new Promise<boolean>((resolve) => {
      startTransition(async () => {
        const result = await work();

        if (!result.success) {
          toast.error(translateApiMessage(result.message ?? '', t));
          resolve(false);
          return;
        }

        if (success) {
          toast.success(success);
        }
        router.refresh();
        resolve(true);
      });
    });
  }

  function moveTo(status: WorkOrderStatus, extra: { reason?: string; resolution?: string } = {}) {
    void run(
      () => changeWorkOrderStatusAction(workOrder.id, { to: status, ...extra }),
      t('fsm.workOrders.actions.statusChanged', {
        status: t(`fsm.workOrders.status.${status}`).toLowerCase(),
      }),
    );
  }

  function handleDialogConfirm() {
    if (!dialog) {
      return;
    }
    const text = dialogText.trim();
    moveTo(dialog, dialog === 'COMPLETED' ? { resolution: text } : { reason: text });
    setDialog(null);
    setDialogText('');
  }

  const removePhoto = (photo: PhotoDto) =>
    void run(
      () => removeWorkOrderPhotoAction(workOrder.id, photo.id),
      t('fsmProof.photos.removed'),
    );

  const actionTestId = (status: WorkOrderStatus) =>
    `work-order-action-${status.toLowerCase().replace('_', '-')}`;
  const nextStep = transitions.find((status) => status === 'IN_PROGRESS' || status === 'COMPLETED');
  const nextIcon: LucideIcon = nextStep === 'COMPLETED' ? CheckCircle2 : CirclePlay;
  const nextLabel =
    nextStep === 'COMPLETED'
      ? t('fsm.workOrders.actions.complete')
      : workOrder.status === 'ON_HOLD'
        ? t('fsm.workOrders.actions.resume')
        : t('fsm.workOrders.actions.start');
  const NextIcon = nextIcon;
  const isBlocked = dialog === 'COMPLETED' && blockers.length > 0;

  const actions = (
    <>
      {workOrder.startedAt ? (
        <Button variant="outline" asChild data-testid="work-order-report">
          <a href={ROUTES.fsm.files.report(workOrder.id)} target="_blank" rel="noreferrer">
            <FileText aria-hidden="true" />
            {t('fsmProof.report.button')}
          </a>
        </Button>
      ) : null}
      {abilities.canEdit && !isFinal ? (
        <Button variant="edit" asChild data-testid="work-order-record-button-edit">
          <Link
            href={`${ROUTES.fsm.workOrders.edit(workOrder.id)}${tab === 'overview' ? '' : `?from=${tab}`}`}
          >
            <Pencil aria-hidden="true" />
            {t('common.edit')}
          </Link>
        </Button>
      ) : null}
      {transitions.includes('CANCELLED') ? (
        <Button
          variant="destructive-soft"
          disabled={isPending}
          onClick={() => setDialog('CANCELLED')}
          data-testid={actionTestId('CANCELLED')}
        >
          <XCircle aria-hidden="true" />
          {t('fsm.workOrders.actions.cancel')}
        </Button>
      ) : null}
      {transitions.includes('ON_HOLD') || nextStep ? (
        <span aria-hidden="true" className="mx-1 hidden h-9 w-px bg-border sm:block" />
      ) : null}
      {transitions.includes('ON_HOLD') ? (
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => setDialog('ON_HOLD')}
          data-testid={actionTestId('ON_HOLD')}
        >
          <CirclePause aria-hidden="true" />
          {t('fsm.workOrders.actions.hold')}
        </Button>
      ) : null}
      {nextStep ? (
        <Button
          variant="confirm"
          disabled={isPending}
          onClick={() => (nextStep === 'IN_PROGRESS' ? moveTo(nextStep) : setDialog('COMPLETED'))}
          data-testid={actionTestId(nextStep)}
        >
          <NextIcon aria-hidden="true" />
          {nextLabel}
        </Button>
      ) : null}
    </>
  );

  return (
    <div className="flex flex-col gap-5" data-testid="work-order-record">
      <RecordHeader
        testId="work-order-header"
        tile={<IconTile icon={ClipboardList} size="lg" />}
        overline={
          <>
            <span className="font-mono text-[11.5px] font-medium tracking-normal">
              {formatWorkOrderNumber(workOrder.number)}
            </span>
            {` · ${workOrder.type.name}`}
            {workOrder.branch ? ` · ${workOrder.branch.code} ${workOrder.branch.name}` : ''}
          </>
        }
        title={workOrder.title}
        titleTestId="work-order-record-title"
        chips={
          <>
            <WorkOrderStatusPill status={workOrder.status} />
            <PriorityBadge priority={workOrder.priority} />
            {due ? (
              <>
                <span aria-hidden="true" className="h-4 w-px bg-border" />
                {due.tone === 'neutral' ? (
                  <span className="text-[13px] text-text-3">
                    {t('fsm.workOrders.record.dueAt')} {due.text}
                  </span>
                ) : (
                  <Pill
                    tone={due.tone}
                    data-testid={due.tone === 'critical' ? 'work-order-overdue' : undefined}
                  >
                    {due.text}
                  </Pill>
                )}
              </>
            ) : null}
          </>
        }
        actions={actions}
        strip={<WorkOrderLifecycle workOrder={workOrder} />}
        tabs={
          <RecordTabs
            label={t('fsmUi.workOrder.tabs.label')}
            current={tab}
            tabs={[
              {
                key: 'overview',
                label: t('fsmUi.workOrder.tabs.overview'),
                icon: LayoutGrid,
                href: base,
                testId: 'work-order-tab-overview',
              },
              {
                key: 'execution',
                label: t('fsmUi.workOrder.tabs.execution'),
                icon: Wrench,
                href: `${base}?tab=execution`,
                count: workOrder.items.length,
                testId: 'work-order-tab-execution',
              },
              {
                key: 'checklist',
                label: t('fsmProof.tabs.checklist'),
                icon: ClipboardCheck,
                href: `${base}?tab=checklist`,
                count: workOrder.checklist?.items.length ?? 0,
                testId: 'work-order-tab-checklist',
              },
              {
                key: 'photos',
                label: t('fsmProof.tabs.photos'),
                icon: Camera,
                href: `${base}?tab=photos`,
                count: workOrder.photos.length,
                testId: 'work-order-tab-photos',
              },
              {
                key: 'history',
                label: t('fsmUi.workOrder.tabs.history'),
                icon: History,
                href: `${base}?tab=history`,
                count: workOrder.events.length,
                testId: 'work-order-tab-history',
              },
            ]}
          />
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {tab === 'execution' ? (
          <WorkOrderExecution
            workOrder={workOrder}
            now={now}
            canRecordItems={canRecord}
            canNote={canNote}
            isPending={isPending}
            onAddItem={(catalogItemId, quantity) =>
              run(
                () => addWorkOrderItemAction(workOrder.id, { catalogItemId, quantity }),
                t('fsm.workOrders.record.itemAdded'),
              )
            }
            onRemoveItem={(item: WorkOrderItemDto) =>
              void run(
                () => removeWorkOrderItemAction(workOrder.id, item.id),
                t('fsm.workOrders.record.itemRemoved'),
              )
            }
            onAddNote={(message) =>
              run(
                () => addWorkOrderNoteAction(workOrder.id, message),
                t('fsm.workOrders.record.noteAdded'),
              )
            }
          >
            <WorkOrderSignature
              workOrder={workOrder}
              canRecord={canRecord}
              isPending={isPending}
              onSign={(signature) =>
                run(
                  () => signWorkOrderAction(workOrder.id, signature),
                  t(
                    signature.missingReason
                      ? 'fsmProof.signature.reasonSaved'
                      : 'fsmProof.signature.saved',
                  ),
                )
              }
            />
          </WorkOrderExecution>
        ) : tab === 'checklist' ? (
          <WorkOrderChecklist
            workOrder={workOrder}
            canRecord={canRecord}
            choices={isFinal ? null : checklistChoices}
            isPending={isPending}
            onChoose={(templateId) =>
              void run(
                () => changeWorkOrderChecklistAction(workOrder.id, templateId),
                t('fsmProof.checklist.applied'),
              )
            }
            onAnswer={(itemId, answer) =>
              run(() => answerChecklistItemAction(workOrder.id, itemId, answer))
            }
            onAddPhoto={(checklistItemId, data) =>
              addWorkOrderPhotoAction(
                workOrder.id,
                { stage: 'DURING', caption: '', checklistItemId },
                data,
              )
            }
            onRemovePhoto={removePhoto}
          />
        ) : tab === 'photos' ? (
          <WorkOrderPhotos
            workOrder={workOrder}
            canRecord={canRecord}
            isPending={isPending}
            onAdd={(stage, data) =>
              addWorkOrderPhotoAction(
                workOrder.id,
                { stage, caption: '', checklistItemId: '' },
                data,
              )
            }
            onCaption={(photo, caption) =>
              void run(
                () => captionWorkOrderPhotoAction(workOrder.id, photo.id, caption),
                t('fsmProof.photos.captionSaved'),
              )
            }
            onRemove={removePhoto}
          />
        ) : tab === 'history' ? (
          <WorkOrderHistory events={workOrder.events} />
        ) : (
          <WorkOrderOverview workOrder={workOrder} executionHref={`${base}?tab=execution`} />
        )}
        <WorkOrderAside workOrder={workOrder} now={now} />
      </div>

      <AlertDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null);
            setDialogText('');
          }
        }}
      >
        <AlertDialogContent data-testid="work-order-status-dialog">
          {dialog ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {dialog === 'COMPLETED'
                    ? `${t('fsm.workOrders.actions.complete')} ${formatWorkOrderNumber(workOrder.number)}`
                    : t(
                        dialog === 'ON_HOLD'
                          ? 'fsm.workOrders.actions.hold_.title'
                          : 'fsm.workOrders.actions.cancel_.title',
                      )}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {dialog === 'COMPLETED'
                    ? workOrder.title
                    : t(
                        dialog === 'ON_HOLD'
                          ? 'fsm.workOrders.actions.hold_.body'
                          : 'fsm.workOrders.actions.cancel_.body',
                      )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {isBlocked ? (
                <Hint icon={ListTodo}>
                  <b className="font-semibold">{t('fsmProof.blockers.title')}</b>
                  <ul className="m-0 mt-1 list-disc pl-4" data-testid="work-order-blockers">
                    {blockers.map((blocker) => (
                      <li key={blocker}>
                        <Link
                          href={`${base}?tab=${BLOCKER_TAB[blocker]}`}
                          onClick={() => setDialog(null)}
                          className="underline underline-offset-2"
                        >
                          {t(`fsmProof.blockers.${blocker}`)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Hint>
              ) : null}
              <div className={isBlocked ? 'hidden' : 'grid gap-1.5'}>
                <Label htmlFor="work-order-status-text">
                  {t(
                    dialog === 'COMPLETED'
                      ? 'fsm.workOrders.actions.complete_.resolution'
                      : 'fsm.workOrders.actions.hold_.reason',
                  )}
                  <span className="ml-0.5 text-fsm-required" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Textarea
                  id="work-order-status-text"
                  rows={dialog === 'COMPLETED' ? 5 : 3}
                  value={dialogText}
                  aria-required="true"
                  onChange={(event) => setDialogText(event.target.value)}
                  data-testid="work-order-status-text"
                />
                {dialog === 'COMPLETED' ? (
                  <p className="m-0 text-[12.5px] text-text-3">
                    {t('fsmUi.workOrder.execution.recap', {
                      total: formatCurrency(itemsTotal),
                      date: formatShortDateTime(workOrder.startedAt, locale),
                    })}
                  </p>
                ) : null}
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel variant="ghost" data-testid="work-order-status-cancel">
                  {t('fsm.workOrders.actions.keep')}
                </AlertDialogCancel>
                <AlertDialogAction
                  variant={dialog === 'CANCELLED' ? 'destructive' : 'confirm'}
                  disabled={isBlocked || dialogText.trim() === ''}
                  onClick={handleDialogConfirm}
                  data-testid="work-order-status-confirm"
                >
                  {t(
                    dialog === 'ON_HOLD'
                      ? 'fsm.workOrders.actions.hold'
                      : dialog === 'CANCELLED'
                        ? 'fsm.workOrders.actions.cancel'
                        : 'fsm.workOrders.actions.complete',
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
