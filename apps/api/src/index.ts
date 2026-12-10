import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { createPrismaClient, isDatabaseReachable } from './lib/prisma';

const env = loadEnv();
const db = createPrismaClient(env.DATABASE_URL);

// Em produção, o mesmo serviço entrega o build do frontend (decisão D-013).
const webDistPath =
  env.NODE_ENV === 'production'
    ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist')
    : undefined;

const app = createApp({ checkDatabase: () => isDatabaseReachable(db) }, { webDistPath });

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
