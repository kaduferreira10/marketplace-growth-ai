import { productInputSchema, savePricingSchema } from '@mgai/shared';
import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createProductService } from './service';

export function createProductRoutes(auth: Auth, db: Database) {
  const service = createProductService(db);
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.list(c.get('user').id)))
    .post('/', jsonBody(productInputSchema), async (c) =>
      c.json(await service.create(c.get('user').id, c.req.valid('json')), 201),
    )
    .get('/:id', async (c) => c.json(await service.get(c.get('user').id, c.req.param('id'))))
    .put('/:id/pricing', jsonBody(savePricingSchema), async (c) =>
      c.json(await service.savePricing(c.get('user').id, c.req.param('id'), c.req.valid('json'))),
    )
    .patch('/:id', jsonBody(productInputSchema), async (c) =>
      c.json(await service.update(c.get('user').id, c.req.param('id'), c.req.valid('json'))),
    )
    .delete('/:id', async (c) => {
      await service.remove(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}
