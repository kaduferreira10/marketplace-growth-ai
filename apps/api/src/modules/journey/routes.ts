import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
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
