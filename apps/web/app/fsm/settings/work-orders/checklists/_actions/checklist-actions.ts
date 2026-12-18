'use server';

import type { ChecklistTemplateFormValues, GridColumnPreferenceItem } from '@oliveira/schemas';
import type { ActionResult } from '@/lib/actions';
import { checklistAccess, checklistGrid } from '../_data-access/checklist-access';

/** Creates the checklist, or updates it when `id` is given; the API checks `work-order-type:manage`. */
export async function saveChecklistAction(
  values: ChecklistTemplateFormValues,
  id?: string,
): Promise<ActionResult & { id?: string }> {
  return checklistAccess.save(values, id);
}

/** All or nothing: one checklist a type uses and none is deleted. */
export async function deleteChecklistsAction(ids: string[]): Promise<ActionResult> {
  return checklistAccess.deleteMany(ids);
}

export async function saveChecklistGridAction(
  columns: GridColumnPreferenceItem[],
): Promise<ActionResult> {
  return checklistGrid.savePreference(columns);
}
