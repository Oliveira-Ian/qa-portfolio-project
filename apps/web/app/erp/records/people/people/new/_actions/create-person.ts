'use server';

import { revalidatePath } from 'next/cache';
import {
  isRegisteredElsewhere,
  personFormSchema,
  personLinkSchema,
  personFormValuesToPayload,
  type PersonFormValues,
} from '@oliveira/schemas';
import { requestPersonCreate, requestPersonLink } from '@/lib/api/persons';
import type { ActionResult } from '@/lib/actions';
import { ROUTES } from '@/lib/navigation/routes';
import { requireSession } from '@/lib/session';

export async function createPersonAction(values: PersonFormValues): Promise<ActionResult> {
  const { token } = await requireSession();
  const parsed = personFormSchema.safeParse(values);

  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? 'Invalid data' };
  }

  const result = await requestPersonCreate(token, personFormValuesToPayload(parsed.data));

  if (!result.success) {
    // 409: the document is the only thing a person can collide on.
    return {
      success: false,
      message: result.error,
      ...(result.status === 409 ? { field: 'document' } : {}),
      isRegisteredElsewhere: isRegisteredElsewhere(result.error),
    };
  }

  revalidatePath(ROUTES.people.list);
  return { success: true };
}

/** Uses the record another product already has for this document, with the types chosen here. */
export async function linkPersonAction(
  values: PersonFormValues,
): Promise<ActionResult & { id?: string }> {
  const { token } = await requireSession();
  const parsed = personLinkSchema.safeParse(values);

  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? 'Invalid data' };
  }

  const result = await requestPersonLink(token, parsed.data);

  if (!result.success) {
    return { success: false, message: result.error };
  }

  revalidatePath(ROUTES.people.list);
  return { success: true, id: result.data.id };
}
