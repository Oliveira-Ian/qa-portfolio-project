import 'server-only';

import { workOrderTypeWriteSchema, type WorkOrderTypeDto } from '@oliveira/schemas';
import { unwrap } from '@/lib/api/client';
import { checklistsApi, workOrderTypesApi } from '@/lib/api/fsm';
import { createRecordAccess } from '@/lib/fsm-records';
import { createGridPreferenceAccess } from '@/lib/grid-preferences';
import { EMPTY_LIST_QUERY } from '@/lib/list-query';
import { ROUTES } from '@/lib/navigation/routes';
import { requireSession } from '@/lib/session';

/** Reads and writes of the FSM's work order types (`/api/fsm/work-order-types`). */
export const workOrderTypeAccess = createRecordAccess({
  api: workOrderTypesApi,
  listPath: ROUTES.fsm.workOrderTypes.list,
  schema: workOrderTypeWriteSchema,
});

/** What the type's form offers: the active checklists, and the type's own even if it no longer is. */
export async function getTypeChecklists(
  type?: WorkOrderTypeDto,
): Promise<{ id: string; name: string }[]> {
  const { token } = await requireSession();
  const { items } = unwrap(
    await checklistsApi.list(token, { ...EMPTY_LIST_QUERY, pageSize: 100 }, { f_active: 'true' }),
  );
  const own = type?.checklistTemplate;
  const active = items.map(({ id, name }) => ({ id, name }));

  return own && !active.some((checklist) => checklist.id === own.id) ? [own, ...active] : active;
}

export const workOrderTypeGrid = createGridPreferenceAccess('fsm-work-order-type-list');
