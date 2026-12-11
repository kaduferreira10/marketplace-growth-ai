import { z } from 'zod';

/** Mensagem do usuário ao estrategista. */
export const MAX_STRATEGIST_MESSAGE = 4_000;

export const strategistMessageSchema = z
  .object({
    content: z
      .string({ error: 'Mensagem inválida.' })
      .trim()
      .min(1, 'Escreva sua mensagem.')
      .max(MAX_STRATEGIST_MESSAGE, `Use no máximo ${MAX_STRATEGIST_MESSAGE} caracteres.`),
  })
  .strict();
export type StrategistMessage = z.infer<typeof strategistMessageSchema>;

/** Eventos do streaming de resposta (SSE). */
export type StrategistStreamEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; messageId: string }
  | { type: 'error'; message: string };
