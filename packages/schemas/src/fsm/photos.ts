import { z } from 'zod';
import { maxLengthMessage } from '../messages.js';

/**
 * Photos of the work and of the equipment, and the customer's signature. The
 * browser shrinks a photo to a JPEG before sending it; the API accepts JPEG and
 * PNG only, recognised by their content — what a PDF report can embed.
 */

export const PHOTO_STAGES = ['BEFORE', 'DURING', 'AFTER'] as const;
export const photoStageSchema = z.enum(PHOTO_STAGES);
export type PhotoStage = z.infer<typeof photoStageSchema>;

export const PHOTO_CONTENT_TYPES = ['image/jpeg', 'image/png'] as const;
export type PhotoContentType = (typeof PHOTO_CONTENT_TYPES)[number];

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_WORK_ORDER_PHOTOS = 60;
export const MAX_EQUIPMENT_PHOTOS = 12;

/** What goes with a work order's photo, as query parameters of the upload. */
export const workOrderPhotoSchema = z.object({
  stage: photoStageSchema,
  caption: z.string().trim().max(200, maxLengthMessage(200)).default(''),
  /** The checklist item it answers, `''` for none. */
  checklistItemId: z.string().trim().default(''),
});
export type WorkOrderPhotoInput = z.infer<typeof workOrderPhotoSchema>;

/** A photo's caption — all an equipment's photo has, and what can change on any photo. */
export const photoCaptionSchema = workOrderPhotoSchema.pick({ caption: true });

export interface PhotoDto {
  id: string;
  /** `null` on an equipment's photo. */
  stage: PhotoStage | null;
  caption: string | null;
  checklistItemId: string | null;
  createdBy: string;
  createdAt: string;
}

/** The type an image really is, from its first bytes; `null` for anything else. */
export function detectPhotoType(bytes: Uint8Array): PhotoContentType | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

  return png.every((byte, index) => bytes[index] === byte) ? 'image/png' : null;
}

const SIGNATURE_PREFIX = 'data:image/png;base64,';

/**
 * The customer's acceptance: who signed and the drawing — or, when nobody
 * could, why. One or the other.
 */
export const signatureWriteSchema = z
  .object({
    signerName: z.string().trim().max(120, maxLengthMessage(120)),
    signerDocument: z.string().trim().max(30, maxLengthMessage(30)),
    /** A PNG data URL, `''` without a signature. */
    image: z
      .string()
      .max(400_000, 'The signature is too large')
      .refine((value) => value === '' || value.startsWith(SIGNATURE_PREFIX), 'Invalid signature'),
    missingReason: z.string().trim().max(300, maxLengthMessage(300)),
  })
  .superRefine((data, ctx) => {
    if (data.missingReason) {
      return;
    }
    if (!data.signerName) {
      ctx.addIssue({
        code: 'custom',
        message: 'Write the name of who signs',
        path: ['signerName'],
      });
    }
    if (!data.image) {
      ctx.addIssue({ code: 'custom', message: 'The signature is missing', path: ['image'] });
    }
  });
export type SignatureWriteInput = z.infer<typeof signatureWriteSchema>;

/** The base64 part of a signature's data URL. */
export function signatureBase64(image: string): string {
  return image.slice(SIGNATURE_PREFIX.length);
}

export interface SignatureDto {
  signerName: string | null;
  signerDocument: string | null;
  /** Why there is no signature; `null` when there is one. */
  missingReason: string | null;
  signedAt: string;
  collectedBy: string;
}
