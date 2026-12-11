import { TASK_SCOPES, taskInputSchema, taskStatusUpdateSchema } from '@mgai/shared';
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createJourneyRepository } from '../journey/repository';
import { createJourneyService } from '../journey/service';
import { createTaskService } from './service';

const listQuery = z.object({ scope: z.enum(TASK_SCOPES).default('ALL') });

export function createTaskRoutes(auth: Auth, db: Database) {
  const service = createTaskService(db);
  // Alterações passam pelo serviço da jornada, que conhece as travas de fase.
  const journeys = createJourneyService(createJourneyRepository(db));
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get(
      '/',
      validator('query', (value, c) => {
        const result = listQuery.safeParse(value);
        if (!result.success) {
          return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Filtro inválido.' } }, 400);
        }
        return result.data;
      }),
      async (c) => c.json(await service.list(c.get('user').id, c.req.valid('query').scope)),
    )
    .post('/', jsonBody(taskInputSchema), async (c) =>
      c.json(await service.create(c.get('user').id, c.req.valid('json')), 201),
    )
    .patch('/:id', jsonBody(taskStatusUpdateSchema), async (c) => {
      const userId = c.get('user').id;
      await journeys.updateTask(userId, c.req.param('id'), c.req.valid('json'));
      return c.json(await service.get(userId, c.req.param('id')));
    })
    .delete('/:id', async (c) => {
      await service.remove(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}
