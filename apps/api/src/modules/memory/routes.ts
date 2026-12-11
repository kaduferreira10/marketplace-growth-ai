import { memoryFactInputSchema } from '@mgai/shared';
import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createMemoryService } from './service';

export function createMemoryRoutes(auth: Auth, db: Database) {
  const service = createMemoryService(db);
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.get(c.get('user').id)))
    .post('/facts', jsonBody(memoryFactInputSchema), async (c) =>
      c.json(await service.addFact(c.get('user').id, c.req.valid('json').text), 201),
    )
    .patch('/facts/:id', jsonBody(memoryFactInputSchema), async (c) =>
      c.json(
        await service.updateFact(c.get('user').id, c.req.param('id'), c.req.valid('json').text),
      ),
    )
    .delete('/facts/:id', async (c) => {
      await service.removeFact(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}
