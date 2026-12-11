import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createJourneyRepository } from '../journey/repository';
import { createJourneyService } from '../journey/service';
import { createDashboardRepository } from './repository';
import { createDashboardService } from './service';

export function createDashboardRoutes(auth: Auth, db: Database) {
  const service = createDashboardService(
    createDashboardRepository(db),
    createJourneyService(createJourneyRepository(db)),
  );
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get('/', async (c) => c.json(await service.get(c.get('user').id)));
}
