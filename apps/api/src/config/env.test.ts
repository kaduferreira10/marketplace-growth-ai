import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

const base = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:5173',
};

describe('loadEnv', () => {
  it('aplica valores padrão em desenvolvimento', () => {
    expect(loadEnv(base)).toEqual({
      ...base,
      NODE_ENV: 'development',
      PORT: 3000,
      AI_PROVIDER: 'simulated',
      AI_MODEL_STRATEGIST: 'simulado',
      AI_MODEL_FAST: 'simulado',
      AI_LIMIT_STRATEGIST_FREE: 20,
      AI_LIMIT_STRATEGIST_PRO: 300,
      AI_LIMIT_LISTING_FREE: 10,
      AI_LIMIT_LISTING_PRO: 100,
    });
  });

  it('converte a porta para número', () => {
    expect(loadEnv({ ...base, PORT: '8080' }).PORT).toBe(8080);
  });

  it('exige DATABASE_URL, segredo com 32+ caracteres e URL do app', () => {
    expect(() => loadEnv({})).toThrow(/BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_URL/);
    expect(() => loadEnv({ ...base, DATABASE_URL: 'mysql://x' })).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ ...base, BETTER_AUTH_SECRET: 'curto' })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('em produção exige Resend, remetente e HTTPS', () => {
    expect(() => loadEnv({ ...base, NODE_ENV: 'production' })).toThrow(
      'Variáveis de ambiente inválidas: BETTER_AUTH_URL, EMAIL_FROM, RESEND_API_KEY',
    );
    expect(
      loadEnv({
        ...base,
        NODE_ENV: 'production',
        BETTER_AUTH_URL: 'https://app.exemplo.com.br',
        RESEND_API_KEY: 'chave-de-exemplo',
        EMAIL_FROM: 'App <no-reply@exemplo.com.br>',
      }).NODE_ENV,
    ).toBe('production');
  });

  it('falha com valores inválidos sem expor os valores', () => {
    let message = '';
    try {
      loadEnv({ ...base, PORT: 'abc', NODE_ENV: 'segredo-123', DATABASE_URL: 'senha-secreta' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe('Variáveis de ambiente inválidas: DATABASE_URL, NODE_ENV, PORT');
    expect(message).not.toMatch(/segredo-123|senha-secreta/);
  });

  it('IA: só o fornecedor simulado é aceito por enquanto; limites numéricos', () => {
    expect(() => loadEnv({ ...base, AI_PROVIDER: 'anthropic' })).toThrow(/AI_PROVIDER/);
    expect(loadEnv({ ...base, AI_LIMIT_STRATEGIST_FREE: '5' }).AI_LIMIT_STRATEGIST_FREE).toBe(5);
    expect(() => loadEnv({ ...base, AI_LIMIT_STRATEGIST_PRO: '-1' })).toThrow(
      /AI_LIMIT_STRATEGIST_PRO/,
    );
  });
});
