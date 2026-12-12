import { createMiddleware } from 'hono/factory';
import type { AuthEnv } from './session';

/**
 * Limite de requisições por usuário em janela fixa, em memória (uma instância do servidor).
 * Protege as rotas que chamam a IA contra rajadas; os limites mensais do plano continuam valendo.
 * Usar depois de `requireAuth`.
 */
export function userRateLimit({
  max,
  windowMs,
  clock = () => Date.now(),
}: {
  max: number;
  windowMs: number;
  clock?: () => number;
}) {
  const hits = new Map<string, { start: number; count: number }>();
  return createMiddleware<AuthEnv>(async (c, next) => {
    const now = clock();
    // Limpa janelas vencidas para a memória não crescer sem limite.
    if (hits.size > 10_000) {
      for (const [key, entry] of hits) if (now - entry.start >= windowMs) hits.delete(key);
    }
    const key = c.get('user').id;
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
    } else if (entry.count >= max) {
      c.header('Retry-After', String(Math.ceil((entry.start + windowMs - now) / 1000)));
      return c.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message: 'Muitas solicitações em pouco tempo. Aguarde um minuto e tente novamente.',
          },
        },
        429,
      );
    } else {
      entry.count++;
    }
    await next();
  });
}

/** Rotas que chamam a IA: no máximo 10 por minuto por usuário (provisório, D-028). */
export const aiRateLimit = () => userRateLimit({ max: 10, windowMs: 60_000 });
