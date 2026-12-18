import type { FastifyInstance } from 'fastify';
import { MAX_EQUIPMENT_PHOTOS, photoCaptionSchema } from '@oliveira/schemas';
import { prisma, withTransaction } from '../../../config/prisma.js';
import { storage, withStoredFile } from '../../../config/storage.js';
import { docsOnlyValidatorCompiler } from '../../../plugins/openapi.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../../shared/errors.js';
import { message, sendSuccess } from '../../../shared/http.js';
import type { WithId } from '../../../shared/params.js';
import { requireCompanyId } from '../../../shared/request-context.js';
import { parseOrThrow } from '../../../shared/validation.js';
import { requirePermission } from '../../auth/authorize.js';
import { acceptPhotos, readPhoto, sendStoredFile, toPhotoDto } from '../photo/photo.js';

type WithPhoto = { Params: { id: string; photoId: string } };

async function findPhoto(equipmentId: string, photoId: string) {
  const photo = await prisma.photo.findFirst({ where: { id: photoId, equipmentId } });

  if (!photo) {
    throw new NotFoundError('Photo not found');
  }

  return photo;
}

/** Photos of an equipment — its nameplate, where it stands — on the equipment's own routes. */
export function registerEquipmentPhotoRoutes(app: FastifyInstance): void {
  acceptPhotos(app);

  const schema = { tags: ['equipment'], security: [{ bearerAuth: [] }] };
  const view = requirePermission('FSM', 'equipment:view');
  const edit = requirePermission('FSM', 'equipment:edit');

  app.get<WithId>(
    '/:id/photos',
    { preHandler: view, schema, config: { errorMessage: 'Failed to list the photos' } },
    async (request, reply) => {
      const rows = await prisma.photo.findMany({
        where: { equipmentId: request.params.id },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });

      return sendSuccess(reply, 200, rows.map(toPhotoDto));
    },
  );

  app.get<WithPhoto>(
    '/:id/photos/:photoId/content',
    { preHandler: view, schema, config: { errorMessage: 'Failed to get the photo' } },
    async (request, reply) =>
      sendStoredFile(reply, await findPhoto(request.params.id, request.params.photoId)),
  );

  app.post<WithId>(
    '/:id/photos',
    {
      preHandler: edit,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { ...schema, querystring: photoCaptionSchema },
      config: { errorMessage: 'Failed to add the photo' },
    },
    async (request, reply) => {
      const { account } = request;

      if (!account) {
        throw new UnauthorizedError();
      }

      const { caption } = parseOrThrow(photoCaptionSchema, request.query);
      const { bytes, contentType } = readPhoto(request.body);
      const equipmentId = request.params.id;
      const photo = await withStoredFile(bytes, contentType, (storageKey) =>
        withTransaction(async (tx) => {
          if (!(await tx.equipment.findUnique({ where: { id: equipmentId } }))) {
            throw new NotFoundError('Equipment not found');
          }
          if ((await tx.photo.count({ where: { equipmentId } })) >= MAX_EQUIPMENT_PHOTOS) {
            throw new ConflictError('This equipment has reached its photo limit');
          }

          return tx.photo.create({
            data: {
              companyId: requireCompanyId(),
              equipmentId,
              caption: caption || null,
              storageKey,
              contentType,
              size: bytes.length,
              createdById: account.id,
              createdByName: account.name,
            },
          });
        }),
      );

      return sendSuccess(reply, 201, toPhotoDto(photo));
    },
  );

  app.put<WithPhoto>(
    '/:id/photos/:photoId',
    {
      preHandler: edit,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { ...schema, body: photoCaptionSchema },
      config: { errorMessage: 'Failed to save the caption' },
    },
    async (request, reply) => {
      const { id } = await findPhoto(request.params.id, request.params.photoId);
      const { caption } = parseOrThrow(photoCaptionSchema, request.body);

      return sendSuccess(
        reply,
        200,
        toPhotoDto(
          await prisma.photo.update({ where: { id }, data: { caption: caption || null } }),
        ),
      );
    },
  );

  app.delete<WithPhoto>(
    '/:id/photos/:photoId',
    { preHandler: edit, schema, config: { errorMessage: 'Failed to remove the photo' } },
    async (request, reply) => {
      const photo = await findPhoto(request.params.id, request.params.photoId);

      await prisma.photo.delete({ where: { id: photo.id } });
      await storage.remove([photo.storageKey]);

      return sendSuccess(reply, 200, message('Photo removed'));
    },
  );
}
