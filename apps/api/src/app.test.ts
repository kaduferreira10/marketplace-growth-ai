import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { healthResponseSchema } from '@mgai/shared';
import { afterAll, describe, expect, it } from 'vitest';
import { createPrismaClient, isDatabaseReachable } from './lib/prisma';
import { createTestApp } from './test/app';

const { app, db } = createTestApp();
afterAll(() => db.$disconnect());

describe('GET /api/health', () => {
  it('responde 200 com payload válido e banco disponível', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(healthResponseSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ status: 'ok', database: 'ok' });
  });

  it('inclui cabeçalhos de segurança', async () => {
    const res = await app.request('/api/health');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBeTruthy();
    expect(res.headers.get('strict-transport-security')).toContain('max-age=');
    expect(res.headers.get('permissions-policy')).toContain('camera=()');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('recusa corpo grande demais (413), antes de qualquer processamento', async () => {
    const res = await app.request('/api/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x'.repeat(200 * 1024) }),
    });
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
  });

  it('informa banco indisponível com 503, sem detalhes internos', async () => {
    // Porta onde não há banco: simula indisponibilidade.
    const offline = createPrismaClient('postgresql://ninguem:senha-falsa@127.0.0.1:1/inexistente');
    const { app: offlineApp, db: otherDb } = createTestApp({
      checkDatabase: () => isDatabaseReachable(offline),
    });
    const res = await offlineApp.request('/api/health');
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({ status: 'degraded', database: 'error' });
    expect(text).not.toMatch(/senha-falsa|ninguem|127\.0\.0\.1|ECONNREFUSED/);
    await offline.$disconnect();
    await otherDb.$disconnect();
  });
});

describe('rotas inexistentes', () => {
  it('rota de API desconhecida responde 404 em JSON', async () => {
    const res = await app.request('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
    });
  });
});

describe('entrega do frontend', () => {
  const dist = mkdtempSync(path.join(tmpdir(), 'mgai-web-'));
  writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>SPA</title>');
  const { app: spaApp, db: spaDb } = createTestApp({ webDistPath: dist });
  afterAll(async () => {
    rmSync(dist, { recursive: true, force: true });
    await spaDb.$disconnect();
  });

  it('entrega o index.html para rotas da SPA', async () => {
    const res = await spaApp.request('/minha-jornada');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>SPA</title>');
  });

  it('não entrega a SPA para rotas de API desconhecidas', async () => {
    const res = await spaApp.request('/api/nao-existe');
    expect(res.status).toBe(404);
  });
});
