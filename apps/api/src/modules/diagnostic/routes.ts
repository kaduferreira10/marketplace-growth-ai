import { diagnosticAnswersSchema, diagnosticDraftSchema } from '@mgai/shared';
import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createDiagnosticRepository } from './repository';
import { createDiagnosticService } from './service';

export function createDiagnosticRoutes(auth: Auth, db: Database) {
  const service = createDiagnosticService(createDiagnosticRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.get(c.get('user').id)))
    .put('/', jsonBody(diagnosticDraftSchema), async (c) => {
      await service.saveDraft(c.get('user').id, c.req.valid('json'));
      return c.json({ ok: true });
    })
    .put('/answers', jsonBody(diagnosticAnswersSchema), async (c) => {
      await service.updateAnswers(c.get('user').id, c.req.valid('json'));
      return c.json({ ok: true });
    })
    .post('/complete', jsonBody(diagnosticAnswersSchema), async (c) => {
      await service.complete(c.get('user').id, c.req.valid('json'));
      return c.json({ ok: true }, 201);
    });
}
