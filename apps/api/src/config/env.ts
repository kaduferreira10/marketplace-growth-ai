import { z } from 'zod';

const postgresUrl = z
  .string()
  .regex(/^postgres(ql)?:\/\//, 'Deve ser uma URL de conexão PostgreSQL');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  /** Conexão usada pela aplicação (no Neon: URL com pooling). */
  DATABASE_URL: postgresUrl,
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
