import type { FastifyInstance, FastifyReply } from 'fastify';
import {
  MAX_PHOTO_BYTES,
  PHOTO_CONTENT_TYPES,
  detectPhotoType,
  type PhotoContentType,
  type PhotoDto,
} from '@oliveira/schemas';
import type { Photo } from '../../../generated/prisma/client.js';
import { storage } from '../../../config/storage.js';
import { BadRequestError, NotFoundError } from '../../../shared/errors.js';

/** What photos of work orders and of equipment share: receiving, checking and serving them. */

/** Lets a plugin's routes receive an image as their body (a `Buffer`). */
export function acceptPhotos(app: FastifyInstance): void {
  app.addContentTypeParser(
    [...PHOTO_CONTENT_TYPES],
    { parseAs: 'buffer', bodyLimit: MAX_PHOTO_BYTES },
    (_request, body, done) => done(null, body),
  );
}

/** The body as an image, its type read from the content — the header is only a claim. */
export function readPhoto(body: unknown): { bytes: Buffer; contentType: PhotoContentType } {
  const contentType = Buffer.isBuffer(body) ? detectPhotoType(body) : null;

  if (!Buffer.isBuffer(body) || !contentType) {
    throw new BadRequestError('Send a JPEG or PNG image');
  }

  return { bytes: body, contentType };
}

export function toPhotoDto(row: Photo): PhotoDto {
  return {
    id: row.id,
    stage: row.stage,
    caption: row.caption,
    checklistItemId: row.checklistItemId,
    createdBy: row.createdByName,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Sends a stored file. A photo's content never changes, so the browser may keep
 * it; `mayChange` is for an address whose file can be replaced.
 */
export async function sendStoredFile(
  reply: FastifyReply,
  file: { storageKey: string; contentType: string },
  { mayChange = false } = {},
): Promise<FastifyReply> {
  const bytes = await storage.get(file.storageKey);

  if (!bytes) {
    throw new NotFoundError('File not found');
  }

  return reply
    .header('Content-Type', file.contentType)
    .header('Cache-Control', mayChange ? 'private, no-cache' : 'private, max-age=86400')
    .send(bytes);
}
