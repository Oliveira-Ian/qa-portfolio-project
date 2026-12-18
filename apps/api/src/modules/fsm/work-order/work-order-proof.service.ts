import {
  MAX_WORK_ORDER_PHOTOS,
  checklistAnswerError,
  detectPhotoType,
  signatureBase64,
  type ChecklistAnswerInput,
  type SignatureWriteInput,
  type WorkOrderDto,
  type WorkOrderPhotoInput,
  isFinalStatus,
} from '@oliveira/schemas';
import { prisma, withTransaction, type TransactionClient } from '../../../config/prisma.js';
import { storage, withStoredFile } from '../../../config/storage.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../../shared/errors.js';
import { requireCompanyId } from '../../../shared/request-context.js';
import { copyChecklist } from '../checklist/checklist-template.module.js';
import { readPhoto } from '../photo/photo.js';
import { checkItemsEditable, visibleTo, type WorkOrderCaller } from './work-order.rules.js';
import { addEvent, findForChange, loadRecord } from './work-order.service.js';

/**
 * The proof of the service on a work order: the checklist's answers, the photos
 * and the customer's signature. All recorded by its technician (or whoever edits
 * work orders) while the work is in progress or on hold, like the materials;
 * what completing needs is `completionBlockers`, in packages/schemas.
 */

const LOCKED = 'Checklist, photos and signature are recorded while the work is in progress';

async function findInProgress(tx: TransactionClient, id: string, caller: WorkOrderCaller) {
  const current = await findForChange(tx, id, caller);

  checkItemsEditable(current.status, caller, current.assigneeMembershipId, LOCKED);

  return current;
}

export const workOrderProofService = {
  /** Gives the work order another checklist, or none — until someone answers it. */
  async setChecklist(
    id: string,
    templateId: string,
    caller: WorkOrderCaller,
  ): Promise<WorkOrderDto> {
    return withTransaction(async (tx) => {
      const current = await findForChange(tx, id, caller);

      if (!caller.can.edit) {
        throw new ForbiddenError();
      }
      if (isFinalStatus(current.status)) {
        throw new ConflictError('A completed or cancelled work order cannot be changed');
      }

      const answered = await tx.workOrderChecklistItem.count({
        where: { workOrderId: id, OR: [{ value: { not: null } }, { photos: { some: {} } }] },
      });

      if (answered > 0) {
        throw new ConflictError('The checklist already has answers and cannot be replaced');
      }

      const name = await copyChecklist(tx, id, templateId || null);

      if (templateId && name === null) {
        throw new BadRequestError('Checklist not found');
      }

      await addEvent(tx, id, caller, { type: 'CHECKLIST_CHANGED', message: name });

      return loadRecord(tx, id, caller);
    });
  },

  async answer(
    id: string,
    itemId: string,
    input: ChecklistAnswerInput,
    caller: WorkOrderCaller,
  ): Promise<WorkOrderDto> {
    return withTransaction(async (tx) => {
      await findInProgress(tx, id, caller);

      const item = await tx.workOrderChecklistItem.findFirst({
        where: { id: itemId, workOrderId: id },
      });

      if (!item) {
        throw new NotFoundError('Item not found');
      }

      const problem = checklistAnswerError(item, input.value);

      if (problem) {
        throw new BadRequestError(problem);
      }

      const isEmpty = input.value === '' && input.note === '';

      await tx.workOrderChecklistItem.update({
        where: { id: itemId },
        data: {
          value: input.value || null,
          note: input.note || null,
          answeredById: isEmpty ? null : caller.accountId,
          answeredByName: isEmpty ? null : caller.name,
          answeredAt: isEmpty ? null : new Date(),
        },
      });

      return loadRecord(tx, id, caller);
    });
  },

  async addPhoto(
    id: string,
    input: WorkOrderPhotoInput,
    body: unknown,
    caller: WorkOrderCaller,
  ): Promise<WorkOrderDto> {
    const { bytes, contentType } = readPhoto(body);

    return withStoredFile(bytes, contentType, (storageKey) =>
      withTransaction(async (tx) => {
        await findInProgress(tx, id, caller);

        if ((await tx.photo.count({ where: { workOrderId: id } })) >= MAX_WORK_ORDER_PHOTOS) {
          throw new ConflictError('This work order has reached its photo limit');
        }

        if (
          input.checklistItemId &&
          !(await tx.workOrderChecklistItem.findFirst({
            where: { id: input.checklistItemId, workOrderId: id },
          }))
        ) {
          throw new BadRequestError('Item not found');
        }

        await tx.photo.create({
          data: {
            companyId: requireCompanyId(),
            workOrderId: id,
            checklistItemId: input.checklistItemId || null,
            stage: input.stage,
            caption: input.caption || null,
            storageKey,
            contentType,
            size: bytes.length,
            createdById: caller.accountId,
            createdByName: caller.name,
          },
        });
        await addEvent(tx, id, caller, { type: 'PHOTO_ADDED', message: input.caption || null });

        return loadRecord(tx, id, caller);
      }),
    );
  },

  async setCaption(
    id: string,
    photoId: string,
    caption: string,
    caller: WorkOrderCaller,
  ): Promise<WorkOrderDto> {
    return withTransaction(async (tx) => {
      await findInProgress(tx, id, caller);

      const { count } = await tx.photo.updateMany({
        where: { id: photoId, workOrderId: id },
        data: { caption: caption || null },
      });

      if (count === 0) {
        throw new NotFoundError('Photo not found');
      }

      return loadRecord(tx, id, caller);
    });
  },

  async removePhoto(id: string, photoId: string, caller: WorkOrderCaller): Promise<WorkOrderDto> {
    const { workOrder, storageKey } = await withTransaction(async (tx) => {
      await findInProgress(tx, id, caller);

      const photo = await tx.photo.findFirst({ where: { id: photoId, workOrderId: id } });

      if (!photo) {
        throw new NotFoundError('Photo not found');
      }

      await tx.photo.delete({ where: { id: photoId } });
      await addEvent(tx, id, caller, { type: 'PHOTO_REMOVED', message: photo.caption });

      return { workOrder: await loadRecord(tx, id, caller), storageKey: photo.storageKey };
    });

    await storage.remove([storageKey]);

    return workOrder;
  },

  /** A photo's file, for whoever may see the work order. */
  async photoFile(id: string, photoId: string, caller: WorkOrderCaller) {
    const photo = await prisma.photo.findFirst({
      where: { id: photoId, workOrderId: id, workOrder: visibleTo(caller) },
      select: { storageKey: true, contentType: true },
    });

    if (!photo) {
      throw new NotFoundError('Photo not found');
    }

    return photo;
  },

  /** The customer's signature, or why there is none. Signing again replaces it. */
  async sign(
    id: string,
    input: SignatureWriteInput,
    caller: WorkOrderCaller,
  ): Promise<WorkOrderDto> {
    const save = async (storageKey: string | null) => {
      const { workOrder, previous } = await withTransaction(async (tx) => {
        await findInProgress(tx, id, caller);

        const existing = await tx.workOrderSignature.findFirst({ where: { workOrderId: id } });

        if (existing) {
          await tx.workOrderSignature.delete({ where: { id: existing.id } });
        }

        await tx.workOrderSignature.create({
          data: {
            companyId: requireCompanyId(),
            workOrderId: id,
            signerName: input.signerName || null,
            signerDocument: input.signerDocument || null,
            storageKey,
            missingReason: storageKey ? null : input.missingReason,
            collectedById: caller.accountId,
            collectedByName: caller.name,
          },
        });
        await addEvent(tx, id, caller, {
          type: 'SIGNED',
          message: storageKey ? input.signerName : input.missingReason,
        });

        return { workOrder: await loadRecord(tx, id, caller), previous: existing?.storageKey };
      });

      if (previous) {
        await storage.remove([previous]);
      }

      return workOrder;
    };

    if (input.missingReason) {
      return save(null);
    }

    const bytes = Buffer.from(signatureBase64(input.image), 'base64');

    if (detectPhotoType(bytes) !== 'image/png') {
      throw new BadRequestError('Invalid signature');
    }

    return withStoredFile(bytes, 'image/png', save);
  },

  async signatureFile(id: string, caller: WorkOrderCaller) {
    const signature = await prisma.workOrderSignature.findFirst({
      where: { workOrderId: id, workOrder: visibleTo(caller) },
      select: { storageKey: true },
    });

    if (!signature?.storageKey) {
      throw new NotFoundError('Signature not found');
    }

    return { storageKey: signature.storageKey, contentType: 'image/png' };
  },
};
