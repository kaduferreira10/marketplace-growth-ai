import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { healthResponseSchema } from '@mgai/shared';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from './app';

describe('GET /api/health', () => {
  it('responde 200 com payload válido', async () => {
    const res = await createApp().request('/api/health');
    expect(res.status).toBe(200);
    expect(healthResponseSchema.safeParse(await res.json()).success).toBe(true);
  });

  it('inclui cabeçalhos de segurança', async () => {
    const res = await createApp().request('/api/health');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBeTruthy();
  });
});

describe('rotas inexistentes', () => {
  it('rota de API desconhecida responde 404 em JSON', async () => {
    const res = await createApp().request('/api/nao-existe');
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
    const res = await createApp({ webDistPath: dist }).request('/minha-jornada');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>SPA</title>');
  });

  it('não entrega a SPA para rotas de API desconhecidas', async () => {
    const res = await createApp({ webDistPath: dist }).request('/api/nao-existe');
    expect(res.status).toBe(404);
  });
});
