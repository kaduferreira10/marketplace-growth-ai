import { randomBytes } from 'node:crypto';
import type { AiDeps } from '../ai/provider';
import { SimulatedLlmProvider } from '../ai/providers/simulated';
import { createApp, type AppOptions } from '../app';
import { createAuth } from '../lib/auth';
import { MemoryEmailSender } from '../lib/email/senders';
import { isDatabaseReachable } from '../lib/prisma';
import { createTestDb } from './db';

export const TEST_ORIGIN = 'http://localhost:5173';

/** App completo para testes: banco de teste real e e-mails capturados em memória. */
export function createTestApp(
  options: AppOptions & { checkDatabase?: () => Promise<boolean>; ai?: Partial<AiDeps> } = {},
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
      ai: {
        provider: new SimulatedLlmProvider(0),
        models: { strategist: 'modelo-teste', fast: 'modelo-teste-rapido' },
        limits: { strategist: { FREE: 3, PRO: 5 }, listing: { FREE: 2, PRO: 4 } },
        ...options.ai,
      },
      appOrigin: TEST_ORIGIN,
    },
    options,
  );
  return { app, db, email, auth };
}
