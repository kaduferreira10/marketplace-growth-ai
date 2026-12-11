import { businessUpdateSchema } from '@mgai/shared';
import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createBusinessRepository } from './repository';
import { createBusinessService } from './service';

/** Perfil comercial: nome, descrição e nicho principal. */
export function createBusinessRoutes(auth: Auth, db: Database) {
  const service = createBusinessService(createBusinessRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.get(c.get('user').id)))
    .patch('/', jsonBody(businessUpdateSchema), async (c) =>
      c.json(await service.update(c.get('user').id, c.req.valid('json'))),
    );
}
