import { Hono } from 'hono';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createAccountRepository } from './repository';

/** Conta (RN-13): exportação dos dados. A exclusão usa o Better Auth (`/api/auth/delete-user`). */
export function createAccountRoutes(auth: Auth, db: Database) {
  const repo = createAccountRepository(db);
  return new Hono<AuthEnv>().use(requireAuth(auth)).get('/export', async (c) => {
    const data = await repo.exportData(c.get('user').id);
    const date = new Date().toISOString().slice(0, 10);
    c.header('Content-Disposition', `attachment; filename="meus-dados-${date}.json"`);
    c.header('Cache-Control', 'no-store');
    return c.json({ exportedAt: new Date().toISOString(), format: 1, ...data });
  });
}
