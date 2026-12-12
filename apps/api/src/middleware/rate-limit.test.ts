import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { asUserId } from '../lib/user-scope';
import { userRateLimit } from './rate-limit';
import type { AuthEnv } from './session';

function app(now: { t: number }) {
  return new Hono<AuthEnv>()
    .use(async (c, next) => {
      const id = c.req.header('x-user') ?? 'a';
      c.set('user', { id: asUserId(id), name: id, email: `${id}@x.test`, emailVerified: true });
      await next();
    })
    .use(userRateLimit({ max: 2, windowMs: 60_000, clock: () => now.t }))
    .post('/', (c) => c.json({ ok: true }));
}

describe('limite de requisições por usuário', () => {
  it('bloqueia acima do máximo na janela, por usuário, e libera na janela seguinte', async () => {
    const now = { t: 0 };
    const a = app(now);
    const post = (user = 'a') => a.request('/', { method: 'POST', headers: { 'x-user': user } });
    expect((await post()).status).toBe(200);
    expect((await post()).status).toBe(200);
    const blocked = await post();
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('60');
    expect(await blocked.json()).toMatchObject({ error: { code: 'RATE_LIMITED' } });
    expect((await post('b')).status).toBe(200);
    now.t = 59_999;
    expect((await post()).status).toBe(429);
    now.t = 60_000;
    expect((await post()).status).toBe(200);
  });
});
