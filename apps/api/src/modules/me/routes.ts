import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createMeRepository } from './repository';
import { createMeService } from './service';

export function createMeRoutes(auth: Auth, db: Database) {
  const service = createMeService(createMeRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.getMe(c.get('user'))));
}
