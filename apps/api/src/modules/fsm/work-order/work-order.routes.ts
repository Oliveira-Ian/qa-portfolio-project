import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  checklistAnswerSchema,
  fsmListQuerySchema,
  photoCaptionSchema,
  signatureWriteSchema,
  workOrderChecklistSchema,
  workOrderItemWriteSchema,
  workOrderNoteSchema,
  workOrderPhotoSchema,
  workOrderRequestSchema,
  workOrderStatusChangeSchema,
} from '@oliveira/schemas';
import { docsOnlyValidatorCompiler } from '../../../plugins/openapi.js';
import { UnauthorizedError } from '../../../shared/errors.js';
import { sendSuccess } from '../../../shared/http.js';
import type { WithId } from '../../../shared/params.js';
import { parseOrThrow } from '../../../shared/validation.js';
import { requireAnyOf, requirePermission, resolvePermissions } from '../../auth/authorize.js';
import { fsmPlugin } from '../crud-routes.js';
import { acceptPhotos, sendStoredFile } from '../photo/photo.js';
import { workOrderProofService } from './work-order-proof.service.js';
import { workOrderService, type WorkOrderCaller } from './work-order.service.js';

/** The caller, with their FSM permissions — what the service decides with. */
async function callerOf(request: FastifyRequest): Promise<WorkOrderCaller> {
  if (!request.account) {
    throw new UnauthorizedError();
  }

  const permissions = await resolvePermissions(request, 'FSM');

  return {
    accountId: request.account.id,
    name: request.account.name,
    membershipId: request.access?.membership?.id ?? null,
    can: {
      view: permissions.has('work-order:view'),
      create: permissions.has('work-order:create'),
      edit: permissions.has('work-order:edit'),
      assign: permissions.has('work-order:assign'),
      changeStatus: permissions.has('work-order:change-status'),
      execute: permissions.has('work-order:execute'),
    },
  };
}

type WithItem = { Params: { id: string; itemId: string } };
type WithPhoto = { Params: { id: string; photoId: string } };

/**
 * Work orders (`/api/fsm/work-orders`). Reading is open to whoever sees every
 * work order (`work-order:view`) and to technicians (`work-order:execute`),
 * who see only theirs — the service narrows it. Each change has its own
 * permission; the service adds what depends on the work order itself (is the
 * caller its technician? may it go to that status now?).
 */
export async function workOrderRoutes(app: FastifyInstance) {
  fsmPlugin(app);
  acceptPhotos(app);

  const security = [{ bearerAuth: [] }];
  const tags = ['work orders'];
  const read = requireAnyOf(
    requirePermission('FSM', 'work-order:view'),
    requirePermission('FSM', 'work-order:execute'),
  );

  app.get(
    '/',
    {
      preHandler: read,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, querystring: fsmListQuerySchema, security },
      config: { errorMessage: 'Failed to list work orders' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderService.list(
          parseOrThrow(fsmListQuerySchema, request.query),
          request.query as Record<string, unknown>,
          await callerOf(request),
        ),
      ),
  );

  app.get(
    '/technicians',
    {
      preHandler: requireAnyOf(
        requirePermission('FSM', 'work-order:assign'),
        requirePermission('FSM', 'work-order:create'),
        requirePermission('FSM', 'work-order:edit'),
      ),
      schema: { tags, security },
      config: { errorMessage: 'Failed to list technicians' },
    },
    async (_request, reply) => sendSuccess(reply, 200, await workOrderService.technicians()),
  );

  app.get(
    '/filter-options',
    {
      preHandler: read,
      schema: { tags, security },
      config: { errorMessage: 'Failed to list the work order filters' },
    },
    async (_request, reply) => sendSuccess(reply, 200, await workOrderService.filterOptions()),
  );

  app.get<WithId>(
    '/:id',
    {
      preHandler: read,
      schema: { tags, security },
      config: { errorMessage: 'Failed to get work order' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderService.getById(request.params.id, await callerOf(request)),
      ),
  );

  app.post(
    '/',
    {
      preHandler: requirePermission('FSM', 'work-order:create'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderRequestSchema, security },
      config: { errorMessage: 'Failed to create work order' },
    },
    async (request, reply) => {
      const { values, timezoneOffset } = parseOrThrow(workOrderRequestSchema, request.body);

      return sendSuccess(
        reply,
        201,
        await workOrderService.create(values, timezoneOffset, await callerOf(request)),
      );
    },
  );

  app.put<WithId>(
    '/:id',
    {
      preHandler: requirePermission('FSM', 'work-order:edit'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderRequestSchema, security },
      config: { errorMessage: 'Failed to update work order' },
    },
    async (request, reply) => {
      const { values, timezoneOffset } = parseOrThrow(workOrderRequestSchema, request.body);

      return sendSuccess(
        reply,
        200,
        await workOrderService.update(
          request.params.id,
          values,
          timezoneOffset,
          await callerOf(request),
        ),
      );
    },
  );

  app.post<WithId>(
    '/:id/status',
    {
      preHandler: requireAnyOf(
        requirePermission('FSM', 'work-order:change-status'),
        requirePermission('FSM', 'work-order:execute'),
      ),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderStatusChangeSchema, security },
      config: { errorMessage: 'Failed to change the work order status' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderService.changeStatus(
          request.params.id,
          parseOrThrow(workOrderStatusChangeSchema, request.body),
          await callerOf(request),
        ),
      ),
  );

  app.post<WithId>(
    '/:id/notes',
    {
      preHandler: read,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderNoteSchema, security },
      config: { errorMessage: 'Failed to add the note' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        201,
        await workOrderService.addNote(
          request.params.id,
          parseOrThrow(workOrderNoteSchema, request.body).message,
          await callerOf(request),
        ),
      ),
  );

  app.post<WithId>(
    '/:id/items',
    {
      preHandler: requireAnyOf(
        requirePermission('FSM', 'work-order:edit'),
        requirePermission('FSM', 'work-order:execute'),
      ),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderItemWriteSchema, security },
      config: { errorMessage: 'Failed to add the item' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        201,
        await workOrderService.addItem(
          request.params.id,
          parseOrThrow(workOrderItemWriteSchema, request.body),
          await callerOf(request),
        ),
      ),
  );

  app.delete<WithItem>(
    '/:id/items/:itemId',
    {
      preHandler: requireAnyOf(
        requirePermission('FSM', 'work-order:edit'),
        requirePermission('FSM', 'work-order:execute'),
      ),
      schema: { tags, security },
      config: { errorMessage: 'Failed to remove the item' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderService.removeItem(
          request.params.id,
          request.params.itemId,
          await callerOf(request),
        ),
      ),
  );

  // The proof of the service: checklist, photos and signature.
  const record = requireAnyOf(
    requirePermission('FSM', 'work-order:edit'),
    requirePermission('FSM', 'work-order:execute'),
  );

  app.put<WithId>(
    '/:id/checklist',
    {
      preHandler: requirePermission('FSM', 'work-order:edit'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: workOrderChecklistSchema, security },
      config: { errorMessage: 'Failed to change the checklist' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderProofService.setChecklist(
          request.params.id,
          parseOrThrow(workOrderChecklistSchema, request.body).templateId,
          await callerOf(request),
        ),
      ),
  );

  app.put<WithItem>(
    '/:id/checklist/:itemId',
    {
      preHandler: record,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: checklistAnswerSchema, security },
      config: { errorMessage: 'Failed to save the answer' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderProofService.answer(
          request.params.id,
          request.params.itemId,
          parseOrThrow(checklistAnswerSchema, request.body),
          await callerOf(request),
        ),
      ),
  );

  // The image is the body; what describes it comes in the query string.
  app.post<WithId>(
    '/:id/photos',
    {
      preHandler: record,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, querystring: workOrderPhotoSchema, security },
      config: { errorMessage: 'Failed to add the photo' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        201,
        await workOrderProofService.addPhoto(
          request.params.id,
          parseOrThrow(workOrderPhotoSchema, request.query),
          request.body,
          await callerOf(request),
        ),
      ),
  );

  app.get<WithPhoto>(
    '/:id/photos/:photoId/content',
    {
      preHandler: read,
      schema: { tags, security },
      config: { errorMessage: 'Failed to get the photo' },
    },
    async (request, reply) =>
      sendStoredFile(
        reply,
        await workOrderProofService.photoFile(
          request.params.id,
          request.params.photoId,
          await callerOf(request),
        ),
      ),
  );

  app.put<WithPhoto>(
    '/:id/photos/:photoId',
    {
      preHandler: record,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: photoCaptionSchema, security },
      config: { errorMessage: 'Failed to save the caption' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderProofService.setCaption(
          request.params.id,
          request.params.photoId,
          parseOrThrow(photoCaptionSchema, request.body).caption,
          await callerOf(request),
        ),
      ),
  );

  app.delete<WithPhoto>(
    '/:id/photos/:photoId',
    {
      preHandler: record,
      schema: { tags, security },
      config: { errorMessage: 'Failed to remove the photo' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderProofService.removePhoto(
          request.params.id,
          request.params.photoId,
          await callerOf(request),
        ),
      ),
  );

  app.put<WithId>(
    '/:id/signature',
    {
      preHandler: record,
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags, body: signatureWriteSchema, security },
      config: { errorMessage: 'Failed to save the signature' },
    },
    async (request, reply) =>
      sendSuccess(
        reply,
        200,
        await workOrderProofService.sign(
          request.params.id,
          parseOrThrow(signatureWriteSchema, request.body),
          await callerOf(request),
        ),
      ),
  );

  app.get<WithId>(
    '/:id/signature/content',
    {
      preHandler: read,
      schema: { tags, security },
      config: { errorMessage: 'Failed to get the signature' },
    },
    async (request, reply) =>
      sendStoredFile(
        reply,
        await workOrderProofService.signatureFile(request.params.id, await callerOf(request)),
        // Signing again replaces it under the same address.
        { mayChange: true },
      ),
  );
}

/**
 * The FSM's dashboard (`/api/fsm/dashboard`): `dashboard:view`. Numbers of
 * every work order with `work-order:view`, of the caller's own otherwise.
 */
export async function fsmDashboardRoutes(app: FastifyInstance) {
  fsmPlugin(app);

  app.get(
    '/',
    {
      preHandler: requirePermission('FSM', 'dashboard:view'),
      schema: { tags: ['dashboard'], security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to load the dashboard' },
    },
    async (request, reply) =>
      sendSuccess(reply, 200, await workOrderService.dashboard(await callerOf(request))),
  );
}
