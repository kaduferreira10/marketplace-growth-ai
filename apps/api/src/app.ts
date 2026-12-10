import path from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import type { HealthResponse } from '@mgai/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';

export interface AppDeps {
  /** Verifica se o banco responde. */
  checkDatabase: () => Promise<boolean>;
}

export interface AppOptions {
  /** Caminho absoluto do build do frontend. Quando informado, o servidor também entrega a SPA. */
  webDistPath?: string;
}

/** Rotas sob `/api`. O tipo é exportado para o cliente RPC do frontend. */
export function createApiRoutes(deps: AppDeps) {
  return new Hono().get('/health', async (c) => {
    const databaseOk = await deps.checkDatabase();
    const body: HealthResponse = {
      status: databaseOk ? 'ok' : 'degraded',
      database: databaseOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
    };
    return c.json(body, databaseOk ? 200 : 503);
  });
}

export type ApiRoutes = ReturnType<typeof createApiRoutes>;

export function createApp(deps: AppDeps, options: AppOptions = {}) {
  const app = new Hono();

  app.use(
    '*',
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    }),
  );

  app.route('/api', createApiRoutes(deps));

  // Rotas de API inexistentes respondem JSON, nunca a SPA.
  app.all('/api/*', (c) =>
    c.json({ error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' } }, 404),
  );

  if (options.webDistPath) {
    // serveStatic resolve `root` a partir do diretório de execução.
    const root = path.relative(process.cwd(), options.webDistPath) || '.';
    app.use('*', serveStatic({ root }));
    // Fallback da SPA: qualquer outra rota entrega o index.html.
    app.get('*', serveStatic({ root, path: 'index.html' }));
  }

  app.notFound((c) =>
    c.json({ error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' } }, 404),
  );

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: { code: 'HTTP_ERROR', message: err.message } }, err.status);
    }
    // Detalhes apenas no log do servidor; o cliente recebe mensagem genérica.
    console.error('[erro não tratado]', err);
    return c.json({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' } }, 500);
  });

  return app;
}
