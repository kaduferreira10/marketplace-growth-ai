import { z } from 'zod';

const postgresUrl = z
  .string()
  .regex(/^postgres(ql)?:\/\//, 'Deve ser uma URL de conexão PostgreSQL');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    /** Conexão usada pela aplicação (no Neon: URL com pooling). */
    DATABASE_URL: postgresUrl,
    /** Segredo de assinatura das sessões. Gere com: openssl rand -base64 32 */
    BETTER_AUTH_SECRET: z.string().min(32),
    /** URL pública do app (ex.: http://localhost:5173 em desenvolvimento). */
    BETTER_AUTH_URL: z.url(),
    /** Obrigatórias em produção; em desenvolvimento/teste os e-mails não são enviados. */
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(3).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    for (const key of ['RESEND_API_KEY', 'EMAIL_FROM'] as const) {
      if (!env[key])
        ctx.addIssue({ code: 'custom', path: [key], message: 'Obrigatória em produção' });
    }
    if (!env.BETTER_AUTH_URL.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['BETTER_AUTH_URL'], message: 'Use HTTPS em produção' });
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Valida as variáveis de ambiente. O servidor não inicia com configuração inválida.
 * A mensagem de erro lista apenas os nomes das variáveis, nunca os valores.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
      .sort()
      .join(', ');
    throw new Error(`Variáveis de ambiente inválidas: ${fields}`);
  }
  return result.data;
}
