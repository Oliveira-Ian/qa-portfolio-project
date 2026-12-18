import type { Metadata } from 'next';
import { NoPermission } from '@/components/platform/no-permission';
import { getTranslator } from '@/lib/i18n/server';
import { parseListQuery, toURLSearchParams } from '@/lib/list-query';
import { can } from '@/lib/permissions';
import { ChecklistList } from './_components/checklist-list';
import { CHECKLIST_FILTERABLE_COLUMNS } from './_components/checklist-filters';
import { checklistAccess, checklistGrid } from './_data-access/checklist-access';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslator();

  return { title: t('fsmProof.checklists.list.title') };
}

interface ChecklistsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The FSM's checklists — the URL holds the page, the sort and the filters. */
export default async function ChecklistsPage({ searchParams }: ChecklistsPageProps) {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return <NoPermission product="FSM" screen="nav.fsm.checklists" />;
  }

  const query = parseListQuery(toURLSearchParams(await searchParams), CHECKLIST_FILTERABLE_COLUMNS);
  const [result, gridPreference] = await Promise.all([
    checklistAccess.list(query),
    checklistGrid.getPreference(),
  ]);

  return <ChecklistList rows={result.items} total={result.total} gridPreference={gridPreference} />;
}
