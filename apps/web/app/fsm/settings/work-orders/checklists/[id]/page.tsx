import type { Metadata } from 'next';
import { NoPermission } from '@/components/platform/no-permission';
import { can } from '@/lib/permissions';
import { ChecklistRecord } from '../_components/checklist-record';
import { checklistAccess } from '../_data-access/checklist-access';

interface ChecklistPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ChecklistPageProps): Promise<Metadata> {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return {};
  }

  return { title: (await checklistAccess.get((await params).id)).name };
}

export default async function ChecklistPage({ params }: ChecklistPageProps) {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return <NoPermission product="FSM" screen="nav.fsm.checklists" />;
  }

  return <ChecklistRecord checklist={await checklistAccess.get((await params).id)} />;
}
