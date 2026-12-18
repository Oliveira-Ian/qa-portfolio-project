import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/navigation/routes';
import { can } from '@/lib/permissions';
import { ChecklistForm } from '../../_components/checklist-form';
import { checklistAccess } from '../../_data-access/checklist-access';

interface EditChecklistPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EditChecklistPageProps): Promise<Metadata> {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return {};
  }

  return { title: (await checklistAccess.get((await params).id)).name };
}

export default async function EditChecklistPage({ params }: EditChecklistPageProps) {
  const { id } = await params;

  if (!(await can('FSM', 'work-order-type:manage'))) {
    redirect(ROUTES.fsm.checklists.view(id));
  }

  return <ChecklistForm mode="edit" checklist={await checklistAccess.get(id)} />;
}
