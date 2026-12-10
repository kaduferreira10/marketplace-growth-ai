import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

describe('loadEnv', () => {
  it('aplica valores padrão', () => {
    expect(loadEnv({})).toEqual({ NODE_ENV: 'development', PORT: 3000 });
  });

  it('converte a porta para número', () => {
    expect(loadEnv({ PORT: '8080', NODE_ENV: 'production' }).PORT).toBe(8080);
  });

  it('falha com valores inválidos sem expor os valores', () => {
    expect(() => loadEnv({ PORT: 'abc', NODE_ENV: 'segredo-123' })).toThrow(
      /Variáveis de ambiente inválidas: NODE_ENV, PORT/,
    );
    expect(() => loadEnv({ NODE_ENV: 'segredo-123' })).not.toThrow(/segredo-123/);
  });
});
