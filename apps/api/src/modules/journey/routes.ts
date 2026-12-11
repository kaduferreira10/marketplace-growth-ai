import { taskStatusUpdateSchema } from '@mgai/shared';
import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createJourneyRepository } from './repository';
import { createJourneyService } from './service';

export function createJourneyRoutes(auth: Auth, db: Database) {
  const service = createJourneyService(createJourneyRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.list(c.get('user').id)))
    .get('/:id', async (c) => c.json(await service.detail(c.get('user').id, c.req.param('id'))))
    .post('/:id/complete-phase', async (c) => {
      await service.completePhase(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}

export function createTaskRoutes(auth: Auth, db: Database) {
  const service = createJourneyService(createJourneyRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .patch('/:id', jsonBody(taskStatusUpdateSchema), async (c) => {
      await service.updateTask(c.get('user').id, c.req.param('id'), c.req.valid('json'));
      return c.json({ ok: true });
    });
}
