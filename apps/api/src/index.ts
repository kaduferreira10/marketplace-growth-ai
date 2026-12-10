import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadEnv } from './config/env';

const env = loadEnv();

// Em produção, o mesmo serviço entrega o build do frontend (decisão D-013).
const webDistPath =
  env.NODE_ENV === 'production'
    ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist')
    : undefined;

const app = createApp({ webDistPath });

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API em execução na porta ${info.port} (${env.NODE_ENV})`);
});
