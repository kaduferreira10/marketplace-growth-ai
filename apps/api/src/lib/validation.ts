import { validator } from 'hono/validator';
import type { z } from 'zod';

/**
 * Valida o corpo JSON com um schema Zod (normalmente de `@mgai/shared`).
 * Inválido: 400 com a primeira mensagem, em português, sem detalhes internos.
 * Usa o `validator` nativo do Hono, o que também tipa o corpo no cliente RPC do frontend.
 */
export function jsonBody<T extends z.ZodType>(schema: T) {
  return validator('json', (value, c) => {
    const result = schema.safeParse(value);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Dados inválidos.';
      return c.json({ error: { code: 'VALIDATION_ERROR', message } }, 400);
    }
    return result.data as z.infer<T>;
  });
}

/** Valida a query string com Zod; inválida: 400 com a primeira mensagem. */
export function queryParams<T extends z.ZodType>(schema: T) {
  return validator('query', (value, c) => {
    const result = schema.safeParse(value);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Parâmetros inválidos.';
      return c.json({ error: { code: 'VALIDATION_ERROR', message } }, 400);
    }
    return result.data as z.infer<T>;
  });
}
