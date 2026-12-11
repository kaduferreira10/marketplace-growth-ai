import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { SimulatedLlmProvider } from './ai/providers/simulated';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { createAuth } from './lib/auth';
import { ConsoleEmailSender, ResendEmailSender } from './lib/email/senders';
import { createPrismaClient, isDatabaseReachable } from './lib/prisma';

const env = loadEnv();
const db = createPrismaClient(env.DATABASE_URL);

// Envio real só em produção; em desenvolvimento os e-mails aparecem no terminal.
const email =
  env.NODE_ENV === 'production' && env.RESEND_API_KEY && env.EMAIL_FROM
    ? new ResendEmailSender(env.RESEND_API_KEY, env.EMAIL_FROM)
    : new ConsoleEmailSender();

const auth = createAuth({
  db,
  email,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
});

// Em produção, o mesmo serviço entrega o build do frontend (decisão D-013).
const webDistPath =
  env.NODE_ENV === 'production'
    ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist')
    : undefined;

const app = createApp(
  {
    checkDatabase: () => isDatabaseReachable(db),
    auth,
    db,
    // Por enquanto só o fornecedor simulado: nenhuma chamada real a IA e nenhum custo (D-025).
    ai: {
      provider: new SimulatedLlmProvider(),
      models: { strategist: env.AI_MODEL_STRATEGIST, fast: env.AI_MODEL_FAST },
      limits: {
        strategist: { FREE: env.AI_LIMIT_STRATEGIST_FREE, PRO: env.AI_LIMIT_STRATEGIST_PRO },
        listing: { FREE: env.AI_LIMIT_LISTING_FREE, PRO: env.AI_LIMIT_LISTING_PRO },
      },
    },
    appOrigin: new URL(env.BETTER_AUTH_URL).origin,
  },
  { webDistPath },
);

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API em execução na porta ${info.port} (${env.NODE_ENV})`);
});

// Encerramento limpo: fecha o servidor e as conexões com o banco.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(async () => {
      await db.$disconnect();
      process.exit(0);
    });
  });
}
