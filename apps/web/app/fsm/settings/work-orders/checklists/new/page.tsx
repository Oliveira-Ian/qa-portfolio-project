import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslator } from '@/lib/i18n/server';
import { ROUTES } from '@/lib/navigation/routes';
import { can } from '@/lib/permissions';
import { ChecklistForm } from '../_components/checklist-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator();

  return { title: t('fsmProof.checklists.form.newTitle') };
}

export default async function NewChecklistPage() {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    redirect(ROUTES.fsm.checklists.list);
  }

  return <ChecklistForm mode="create" />;
}
