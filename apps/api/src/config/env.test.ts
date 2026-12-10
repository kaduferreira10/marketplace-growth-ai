import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

const DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';

describe('loadEnv', () => {
  it('aplica valores padrão', () => {
    expect(loadEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL,
    });
  });

  it('converte a porta para número', () => {
    expect(loadEnv({ DATABASE_URL, PORT: '8080', NODE_ENV: 'production' }).PORT).toBe(8080);
  });

  it('exige DATABASE_URL válida', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ DATABASE_URL: 'mysql://x' })).toThrow(/DATABASE_URL/);
  });

  it('falha com valores inválidos sem expor os valores', () => {
    let message = '';
    try {
      loadEnv({ PORT: 'abc', NODE_ENV: 'segredo-123', DATABASE_URL: 'senha-secreta' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe('Variáveis de ambiente inválidas: DATABASE_URL, NODE_ENV, PORT');
    expect(message).not.toMatch(/segredo-123|senha-secreta/);
  });
});
