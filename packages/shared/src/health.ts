import { z } from 'zod';

/** Resposta da rota de verificação de saúde da API (`GET /api/health`). */
export const healthResponseSchema = z.object({
  /** `ok`: tudo funcionando. `degraded`: a API responde, mas o banco não. */
  status: z.enum(['ok', 'degraded']),
  database: z.enum(['ok', 'error']),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
