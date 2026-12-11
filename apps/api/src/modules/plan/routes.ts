import { PLAN_ITEM_KINDS, planItemInputSchema, planItemUpdateSchema } from '@mgai/shared';
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createPlanService } from './service';

const listQuery = z.object({ kind: z.enum(PLAN_ITEM_KINDS).optional() });

export function createPlanRoutes(auth: Auth, db: Database) {
  const service = createPlanService(db);
  return new Hono<AuthEnv>()
    .use(requireAuth(auth))
    .get(
      '/',
      validator('query', (value, c) => {
        const result = listQuery.safeParse(value);
        if (!result.success) {
          return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Tipo inválido.' } }, 400);
        }
        return result.data;
      }),
      async (c) => c.json(await service.list(c.get('user').id, c.req.valid('query').kind)),
    )
    .post('/', jsonBody(planItemInputSchema), async (c) =>
      c.json(await service.create(c.get('user').id, c.req.valid('json')), 201),
    )
    .patch('/:id', jsonBody(planItemUpdateSchema), async (c) =>
      c.json(await service.update(c.get('user').id, c.req.param('id'), c.req.valid('json'))),
    )
    .delete('/:id', async (c) => {
      await service.remove(c.get('user').id, c.req.param('id'));
      return c.json({ ok: true });
    });
}
