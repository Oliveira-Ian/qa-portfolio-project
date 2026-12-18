import 'server-only';

import { checklistTemplateWriteSchema } from '@oliveira/schemas';
import { checklistsApi } from '@/lib/api/fsm';
import { createRecordAccess } from '@/lib/fsm-records';
import { createGridPreferenceAccess } from '@/lib/grid-preferences';
import { ROUTES } from '@/lib/navigation/routes';

/** Reads and writes of the FSM's checklists (`/api/fsm/checklists`). */
export const checklistAccess = createRecordAccess({
  api: checklistsApi,
  listPath: ROUTES.fsm.checklists.list,
  schema: checklistTemplateWriteSchema,
});

export const checklistGrid = createGridPreferenceAccess('fsm-checklist-list');
