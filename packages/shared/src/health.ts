import { z } from 'zod';

/** Resposta da rota de verificação de saúde da API (`GET /api/health`). */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
