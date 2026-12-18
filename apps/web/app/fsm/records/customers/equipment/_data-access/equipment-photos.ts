import 'server-only';

import { revalidatePath } from 'next/cache';
import type { PhotoDto } from '@oliveira/schemas';
import type { ActionResult } from '@/lib/actions';
import { unwrap, type ApiResult } from '@/lib/api/client';
import {
  requestEquipmentPhotoAdd,
  requestEquipmentPhotoCaption,
  requestEquipmentPhotoRemove,
  requestEquipmentPhotos,
} from '@/lib/api/fsm';
import { ROUTES } from '@/lib/navigation/routes';
import { requireSession } from '@/lib/session';

/** An equipment's photos (`/api/fsm/equipment/:id/photos`). */
export async function getEquipmentPhotos(id: string): Promise<PhotoDto[]> {
  const { token } = await requireSession();

  return unwrap(await requestEquipmentPhotos(token, id));
}

function settle(id: string, result: ApiResult<unknown>): ActionResult {
  if (!result.success) {
    return { success: false, message: result.error };
  }

  revalidatePath(ROUTES.fsm.equipment.view(id));

  return { success: true };
}

export async function addEquipmentPhoto(id: string, file: Blob): Promise<ActionResult> {
  const { token } = await requireSession();

  return settle(id, await requestEquipmentPhotoAdd(token, id, file));
}

export async function captionEquipmentPhoto(
  id: string,
  photoId: string,
  caption: string,
): Promise<ActionResult> {
  const { token } = await requireSession();

  return settle(id, await requestEquipmentPhotoCaption(token, id, photoId, caption));
}

export async function removeEquipmentPhoto(id: string, photoId: string): Promise<ActionResult> {
  const { token } = await requireSession();

  return settle(id, await requestEquipmentPhotoRemove(token, id, photoId));
}
