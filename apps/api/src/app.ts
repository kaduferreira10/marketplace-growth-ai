import path from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import type { HealthResponse } from '@mgai/shared';
import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import { HTTPException } from 'hono/http-exception';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import type { AiDeps } from './ai/provider';
import type { Auth } from './lib/auth';
import type { Database } from './lib/prisma';
import { AppError } from './lib/errors';
import { createAccountRoutes } from './modules/account/routes';
import { createActivityRoutes } from './modules/activities/routes';
import { createBusinessRoutes } from './modules/business/routes';
import { createDashboardRoutes } from './modules/dashboard/routes';
import { createDiagnosticRoutes } from './modules/diagnostic/routes';
import { createFeeProfileRoutes } from './modules/fee-profiles/routes';
import { createMemoryRoutes } from './modules/memory/routes';
import { createListingRoutes } from './modules/listings/routes';
import { createJourneyRoutes } from './modules/journey/routes';
import { createMeRoutes } from './modules/me/routes';
import { createStrategistRoutes } from './modules/strategist/routes';
import { createPlanRoutes } from './modules/plan/routes';
import { createProductRoutes } from './modules/products/routes';
import { createSupplierRoutes } from './modules/suppliers/routes';
import { createTaskRoutes } from './modules/tasks/routes';

export interface AppDeps {
  /** Verifica se o banco responde. */
  checkDatabase: () => Promise<boolean>;
  auth: Auth;
  db: Database;
  /** Fornecedor de IA, modelos por papel e limites (D-025). */
  ai: AiDeps;
  /** Origem pública do app (ex.: https://app.exemplo.com.br), usada na proteção CSRF. */
  appOrigin: string;
}

export interface AppOptions {
  /** Caminho absoluto do build do frontend. Quando informado, o servidor também entrega a SPA. */
  webDistPath?: string;
}

/** Rotas sob `/api`. O tipo é exportado para o cliente RPC do frontend. */
export function createApiRoutes(deps: AppDeps) {
  return new Hono()
    .get('/health', async (c) => {
      const databaseOk = await deps.checkDatabase();
      const body: HealthResponse = {
        status: databaseOk ? 'ok' : 'degraded',
        database: databaseOk ? 'ok' : 'error',
        timestamp: new Date().toISOString(),
      };
      return c.json(body, databaseOk ? 200 : 503);
    })
    .route('/me', createMeRoutes(deps.auth, deps.db))
    .route('/account', createAccountRoutes(deps.auth, deps.db))
    .route('/diagnostic', createDiagnosticRoutes(deps.auth, deps.db))
    .route('/dashboard', createDashboardRoutes(deps.auth, deps.db))
    .route('/journeys', createJourneyRoutes(deps.auth, deps.db))
    .route('/tasks', createTaskRoutes(deps.auth, deps.db))
    .route('/business/memory', createMemoryRoutes(deps.auth, deps.db))
    .route('/business', createBusinessRoutes(deps.auth, deps.db))
    .route('/suppliers', createSupplierRoutes(deps.auth, deps.db))
    .route('/products', createProductRoutes(deps.auth, deps.db))
    .route('/plan-items', createPlanRoutes(deps.auth, deps.db))
    .route('/activities', createActivityRoutes(deps.auth, deps.db))
    .route('/fee-profiles', createFeeProfileRoutes(deps.auth, deps.db))
    .route('/strategist', createStrategistRoutes(deps.auth, deps.db, deps.ai))
    .route('/listings', createListingRoutes(deps.auth, deps.db, deps.ai));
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
      // O app não usa câmera, microfone, localização nem pagamentos do navegador.
      permissionsPolicy: { camera: [], microphone: [], geolocation: [], payment: [] },
    }),
  );

  // Corpo das requisições limitado (a maior entrada válida, um anúncio editado, fica bem abaixo).
  app.use(
    '/api/*',
    bodyLimit({
      maxSize: 100 * 1024,
      onError: (c) =>
        c.json(
          {
            error: { code: 'PAYLOAD_TOO_LARGE', message: 'Os dados enviados são grandes demais.' },
          },
          413,
        ),
    }),
  );

  // Requisições que alteram dados só são aceitas a partir da origem do próprio app.
  app.use('/api/*', csrf({ origin: deps.appOrigin }));

  // Better Auth: cadastro, login, sessão, verificação de e-mail e recuperação de senha.
  app.on(['GET', 'POST'], '/api/auth/*', (c) => deps.auth.handler(c.req.raw));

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
    if (err instanceof AppError) {
      return c.json({ error: { code: err.code, message: err.message } }, err.status);
    }
    if (err instanceof HTTPException) {
      return c.json({ error: { code: 'HTTP_ERROR', message: err.message } }, err.status);
    }
    // Detalhes apenas no log do servidor; o cliente recebe mensagem genérica.
    console.error('[erro não tratado]', err);
    return c.json({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' } }, 500);
  });

  return app;
}
