import { listingGenerateSchema, listingUpdateSchema } from '@mgai/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AiDeps } from '../../ai/provider';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody, queryParams } from '../../lib/validation';
import { aiRateLimit } from '../../middleware/rate-limit';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createListingService } from './service';

const listQuery = z.object({ productId: z.string().min(1).optional() });

export function createListingRoutes(auth: Auth, db: Database, ai: AiDeps) {
  const service = createListingService(db, ai);
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/usage', async (c) => c.json(await service.quota(c.get('user').id)))
    .get('/', queryParams(listQuery), async (c) =>
      c.json(await service.list(c.get('user').id, c.req.valid('query').productId)),
    )
    .post('/generate', aiRateLimit(), jsonBody(listingGenerateSchema), async (c) =>
      c.json(await service.generate(c.get('user').id, c.req.valid('json')), 201),
    )
    .get('/:id', async (c) => c.json(await service.get(c.get('user').id, c.req.param('id'))))
    .put('/:id', jsonBody(listingUpdateSchema), async (c) =>
      c.json(await service.update(c.get('user').id, c.req.param('id'), c.req.valid('json'))),
    )
    .delete('/:id', async (c) => {
      await service.remove(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}
