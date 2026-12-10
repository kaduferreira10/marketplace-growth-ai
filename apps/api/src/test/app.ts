import { randomBytes } from 'node:crypto';
import { createApp, type AppOptions } from '../app';
import { createAuth } from '../lib/auth';
import { MemoryEmailSender } from '../lib/email/senders';
import { isDatabaseReachable } from '../lib/prisma';
import { createTestDb } from './db';

export const TEST_ORIGIN = 'http://localhost:5173';

/** App completo para testes: banco de teste real e e-mails capturados em memória. */
export function createTestApp(
  options: AppOptions & { checkDatabase?: () => Promise<boolean> } = {},
) {
  const db = createTestDb();
  const email = new MemoryEmailSender();
  const auth = createAuth({
    db,
    email,
    secret: randomBytes(32).toString('hex'),
    baseURL: TEST_ORIGIN,
  });
  const app = createApp(
    {
      checkDatabase: options.checkDatabase ?? (() => isDatabaseReachable(db)),
      auth,
      db,
      appOrigin: TEST_ORIGIN,
    },
    options,
  );
  return { app, db, email, auth };
}
