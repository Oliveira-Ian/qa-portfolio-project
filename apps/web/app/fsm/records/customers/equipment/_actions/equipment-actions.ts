'use server';

import type {
  CustomerOptionDto,
  EquipmentFormValues,
  GridColumnPreferenceItem,
} from '@oliveira/schemas';
import type { ActionResult } from '@/lib/actions';
import { getCustomerOptions } from '../_data-access/customer-options';
import { equipmentAccess, equipmentGrid } from '../_data-access/equipment-access';
import {
  addEquipmentPhoto,
  captionEquipmentPhoto,
  removeEquipmentPhoto,
} from '../_data-access/equipment-photos';

/** Creates the equipment, or updates it when `id` is given. */
export async function saveEquipmentAction(
  values: EquipmentFormValues,
  id?: string,
): Promise<ActionResult & { id?: string }> {
  return equipmentAccess.save(values, id);
}

/** All or nothing: one item with work orders and none is deleted. */
export async function deleteEquipmentAction(ids: string[]): Promise<ActionResult> {
  return equipmentAccess.deleteMany(ids);
}

/** One photo, already shrunk by the browser, in the `file` field. */
export async function addEquipmentPhotoAction(id: string, data: FormData): Promise<ActionResult> {
  const file = data.get('file');

  return file instanceof Blob
    ? addEquipmentPhoto(id, file)
    : { success: false, message: 'Invalid data' };
}

export async function captionEquipmentPhotoAction(
  id: string,
  photoId: string,
  caption: string,
): Promise<ActionResult> {
  return captionEquipmentPhoto(id, photoId, caption);
}

export async function removeEquipmentPhotoAction(
  id: string,
  photoId: string,
): Promise<ActionResult> {
  return removeEquipmentPhoto(id, photoId);
}

export async function saveEquipmentGridAction(
  columns: GridColumnPreferenceItem[],
): Promise<ActionResult> {
  return equipmentGrid.savePreference(columns);
}

/** The customer picker's search — the API checks the caller may see them. */
export async function searchCustomerOptionsAction(search: string): Promise<CustomerOptionDto[]> {
  return getCustomerOptions(search);
}
