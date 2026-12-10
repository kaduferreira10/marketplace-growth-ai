import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { healthResponseSchema } from '@mgai/shared';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createPrismaClient, isDatabaseReachable } from './lib/prisma';
import { createTestDb } from './test/db';

const healthyDeps = { checkDatabase: async () => true };

describe('GET /api/health', () => {
  it('responde 200 com payload válido', async () => {
    const res = await createApp(healthyDeps).request('/api/health');
    expect(res.status).toBe(200);
    expect(healthResponseSchema.safeParse(await res.json()).success).toBe(true);
  });

  it('inclui cabeçalhos de segurança', async () => {
    const res = await createApp(healthyDeps).request('/api/health');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBeTruthy();
  });
});

describe('GET /api/health com banco real', () => {
  const db = createTestDb();
  // Porta onde não há banco: simula indisponibilidade.
  const offline = createPrismaClient('postgresql://ninguem:senha-falsa@127.0.0.1:1/inexistente');
  afterAll(async () => {
    await db.$disconnect();
    await offline.$disconnect();
  });

  it('informa banco disponível', async () => {
    const res = await createApp({ checkDatabase: () => isDatabaseReachable(db) }).request(
      '/api/health',
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'ok', database: 'ok' });
  });

  it('informa banco indisponível com 503, sem detalhes internos', async () => {
    const res = await createApp({ checkDatabase: () => isDatabaseReachable(offline) }).request(
      '/api/health',
    );
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({ status: 'degraded', database: 'error' });
    expect(text).not.toMatch(/senha-falsa|ninguem|127\.0\.0\.1|ECONNREFUSED/);
  });
});

describe('rotas inexistentes', () => {
  it('rota de API desconhecida responde 404 em JSON', async () => {
    const res = await createApp(healthyDeps).request('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
    });
  });
});

describe('entrega do frontend', () => {
  const dist = mkdtempSync(path.join(tmpdir(), 'mgai-web-'));
  writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>SPA</title>');
  afterAll(() => rmSync(dist, { recursive: true, force: true }));

  it('entrega o index.html para rotas da SPA', async () => {
    const res = await createApp(healthyDeps, { webDistPath: dist }).request('/minha-jornada');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>SPA</title>');
  });

  it('não entrega a SPA para rotas de API desconhecidas', async () => {
    const res = await createApp(healthyDeps, { webDistPath: dist }).request('/api/nao-existe');
    expect(res.status).toBe(404);
  });
});
