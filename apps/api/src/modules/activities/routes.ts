import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createActivityService } from './service';

export function createActivityRoutes(auth: Auth, db: Database) {
  const service = createActivityService(db);
  return new Hono<AuthEnv>().use(requireAuth(auth)).get('/', async (c) => {
    const cursor = c.req.query('cursor') || undefined;
    return c.json(await service.page(c.get('user').id, cursor));
  });
}
