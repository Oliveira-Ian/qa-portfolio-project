'use client';

import Link from 'next/link';
import { ListChecks, Tags } from 'lucide-react';
import type { WorkOrderTypeDto } from '@oliveira/schemas';
import { RuleState } from '@/components/fsm/option-card';
import { EditRecordButton, SeeWorkOrdersButton } from '@/components/fsm/record-actions';
import {
  IconTile,
  ReadOnlyField,
  RecordFacts,
  RecordHeader,
  SectionCard,
} from '@/components/fsm/record-layout';
import { ActivePill } from '@/components/fsm/status-pill';
import { PriorityBadge } from '@/components/fsm/work-order-badges';
import { formatDuration } from '@/lib/fsm-format';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import { WORK_ORDER_TYPE_RULES } from './work-order-type-rules';

/** A work order type: what it suggests to a new work order, then what it demands of it. */
export function WorkOrderTypeRecord({
  type,
  canViewWorkOrders,
}: {
  type: WorkOrderTypeDto;
  canViewWorkOrders: boolean;
}) {
  const t = useT();

  return (
    <div className="flex flex-col gap-5" data-testid="work-order-type-record">
      <RecordHeader
        testId="work-order-type-header"
        tile={<IconTile icon={Tags} size="lg" />}
        overline={t('fsmUi.workOrderType.overline')}
        title={type.name}
        titleTestId="work-order-type-record-title"
        chips={<ActivePill isActive={type.active} />}
        actions={
          <>
            <EditRecordButton
              href={ROUTES.fsm.workOrderTypes.edit(type.id)}
              testId="work-order-type-form-button-edit"
            />
            {canViewWorkOrders && type.workOrderCount > 0 ? (
              <SeeWorkOrdersButton
                filter="type"
                value={type.id}
                testId="work-order-type-see-work-orders"
              />
            ) : null}
          </>
        }
        strip={
          <RecordFacts
            facts={[
              {
                label: t('fsmUi.workOrderType.priority'),
                value: type.defaultPriority ? (
                  <PriorityBadge priority={type.defaultPriority} className="text-[15px]" />
                ) : (
                  '—'
                ),
              },
              {
                label: t('fsmUi.workOrderType.duration'),
                value: type.estimatedMinutes ? formatDuration(type.estimatedMinutes, t) : '—',
              },
              {
                label: t('fsmUi.workOrderType.sla'),
                value: type.slaHours
                  ? t('fsmUi.workOrderType.slaValue', { count: type.slaHours })
                  : '—',
                ...(type.slaHours ? { hint: t('fsmUi.workOrderType.slaHint') } : {}),
              },
              { label: t('fsmUi.workOrderType.workOrders'), value: type.workOrderCount },
            ]}
          />
        }
      />
      <div className="flex flex-col gap-4">
        <SectionCard
          icon={Tags}
          title={t('fsm.workOrderTypes.form.section.title')}
          description={t('fsm.workOrderTypes.form.section.body')}
        >
          <ReadOnlyField
            label={t('fsm.workOrderTypes.form.fields.description')}
            value={type.description}
            multiline
            span="col-span-12 md:col-span-8"
          />
          <ReadOnlyField
            label={t('fsmProof.workOrderType.checklist')}
            value={
              type.checklistTemplate ? (
                <Link
                  href={ROUTES.fsm.checklists.view(type.checklistTemplate.id)}
                  className="hover:underline"
                  data-testid="work-order-type-checklist-link"
                >
                  {type.checklistTemplate.name}
                </Link>
              ) : null
            }
            span="col-span-12 md:col-span-4"
          />
        </SectionCard>
        <SectionCard
          icon={ListChecks}
          title={t('fsmUi.workOrderType.rules')}
          description={t('fsmUi.workOrderType.rulesBody')}
        >
          {WORK_ORDER_TYPE_RULES.map((rule) => (
            <RuleState
              key={rule.name}
              title={t(rule.titleKey)}
              description={t(rule.bodyKey)}
              isOn={type[rule.name]}
              testId={`work-order-type-rule-${rule.name}`}
            />
          ))}
        </SectionCard>
      </div>
    </div>
  );
}
