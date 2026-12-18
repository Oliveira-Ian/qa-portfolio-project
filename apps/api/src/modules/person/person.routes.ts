import type { FastifyInstance } from 'fastify';
import {
  personCreateSchema,
  personDeleteManySchema,
  personLinkSchema,
  personListQuerySchema,
  personUpdateSchema,
} from '@oliveira/schemas';
import { docsOnlyValidatorCompiler } from '../../plugins/openapi.js';
import type { WithId } from '../../shared/params.js';
import { requireAuth } from '../auth/require-auth.js';
import { requirePermission, requireProductAccess } from '../auth/authorize.js';
import { personController } from './person.controller.js';

/**
 * Every person endpoint needs a session (`requireAuth`, plugin-wide), a seat in
 * the ERP (`requireProductAccess`, plugin-wide — the people registry is the
 * ERP's) and the matching permission (`requirePermission`, per route — granted
 * by a profile, and no role is exempt: docs/adr/0018). `errorMessage`
 * is the copy an unexpected failure answers with, declared per route so the
 * documented wording lives next to the handler it describes.
 *
 * `schema` + `validatorCompiler: docsOnlyValidatorCompiler` on every route:
 * documents the request shape for Swagger without changing how it's actually
 * validated (still `parseOrThrow(...)` in the controller) — see
 * `plugins/openapi.ts` for why.
 */
export async function personRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);
  app.addHook('preHandler', requireProductAccess('ERP'));

  app.get(
    '/',
    {
      preHandler: requirePermission('ERP', 'person:view'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: {
        tags: ['persons'],
        querystring: personListQuerySchema,
        security: [{ bearerAuth: [] }],
      },
      config: { errorMessage: 'Failed to list persons' },
    },
    personController.list,
  );
  // A static route ahead of `/:id` — Fastify's router already prioritizes
  // static segments over parametric ones regardless of registration order,
  // but the ordering here still reads as "the more specific route first".
  app.get(
    '/summary',
    {
      preHandler: requirePermission('ERP', 'person:view'),
      schema: { tags: ['persons'], security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to load registry summary' },
    },
    personController.summary,
  );
  app.get<WithId>(
    '/:id',
    {
      preHandler: requirePermission('ERP', 'person:view'),
      schema: { tags: ['persons'], security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to get person' },
    },
    personController.getById,
  );
  app.post(
    '/',
    {
      preHandler: requirePermission('ERP', 'person:create'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags: ['persons'], body: personCreateSchema, security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to create person' },
    },
    personController.create,
  );
  // Someone another product registered, brought into the ERP instead of registered again.
  app.post(
    '/link',
    {
      preHandler: requirePermission('ERP', 'person:create'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags: ['persons'], body: personLinkSchema, security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to link person' },
    },
    personController.link,
  );
  app.put<WithId>(
    '/:id',
    {
      preHandler: requirePermission('ERP', 'person:edit'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags: ['persons'], body: personUpdateSchema, security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to update person' },
    },
    personController.update,
  );
  app.delete<WithId>(
    '/:id',
    {
      preHandler: requirePermission('ERP', 'person:delete'),
      schema: { tags: ['persons'], security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to delete person' },
    },
    personController.remove,
  );
  // A separate route rather than accepting `ids` on `/:id` — the two request
  // shapes (path param vs body) aren't worth conflating into one handler.
  app.delete(
    '/',
    {
      preHandler: requirePermission('ERP', 'person:delete'),
      validatorCompiler: docsOnlyValidatorCompiler,
      schema: { tags: ['persons'], body: personDeleteManySchema, security: [{ bearerAuth: [] }] },
      config: { errorMessage: 'Failed to delete people' },
    },
    personController.removeMany,
  );
}
