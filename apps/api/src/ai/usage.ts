import type { AiFeature } from '../generated/prisma/enums';
import { AppError } from '../lib/errors';
import type { Database } from '../lib/prisma';
import type { UserId } from '../lib/user-scope';
import type { AiLimits, LlmUsage } from './provider';

/**
 * Início do mês civil no fuso de São Paulo (RN-11.3), em UTC. O Brasil não tem horário de
 * verão desde 2019, então o deslocamento é fixo em −3 h.
 */
export function monthWindow(now: Date) {
  const local = new Date(now.getTime() - 3 * 3_600_000);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  return {
    start: new Date(Date.UTC(y, m, 1, 3)),
    end: new Date(Date.UTC(y, m + 1, 1, 3)),
  };
}

/** Tentativas de gerar a análise inicial por mês (provisório, D-026). */
export const ONBOARDING_ATTEMPTS_PER_MONTH = 5;

/** Plano vigente: Pro ativo e dentro da validade; senão, Gratuito. */
async function currentPlan(db: Database, userId: UserId, now: Date) {
  const sub = await db.subscription.findUnique({
    where: { userId },
    select: { plan: true, status: true, endsAt: true },
  });
  const active = sub?.status === 'ACTIVE' && (!sub.endsAt || sub.endsAt > now);
  return active && sub ? sub.plan : 'FREE';
}

/** Recursos com limite mensal por plano e o que conta como uso (só chamadas com sucesso). */
const LIMITED = {
  strategist: {
    feature: 'STRATEGIST',
    message: (n: number) => `as ${n} consultas ao estrategista`,
  },
  listing: {
    feature: 'LISTING',
    message: (n: number) => `as ${n} gerações de anúncio`,
  },
} as const satisfies Record<keyof AiLimits, { feature: AiFeature; message: (n: number) => string }>;
export type LimitedFeature = keyof AiLimits;

/**
 * Verificação de limite **antes** da chamada e registro de uso depois (CLAUDE.md, seção 6).
 * Cada mensagem ao estrategista conta uma consulta (RN-05.7) e cada anúncio gerado, uma geração
 * (RN-09.5); falhas não contam.
 */
export function createAiUsageService(db: Database, limits: AiLimits, clock = () => new Date()) {
  /** Consumo do mês de um recurso com limite por plano (RN-11). */
  async function quota(userId: UserId, feature: LimitedFeature) {
    const now = clock();
    const { start, end } = monthWindow(now);
    const [plan, used] = await Promise.all([
      currentPlan(db, userId, now),
      db.aiUsage.count({
        where: {
          userId,
          feature: LIMITED[feature].feature,
          success: true,
          createdAt: { gte: start, lt: end },
        },
      }),
    ]);
    return { plan, used, limit: limits[feature][plan], resetsAt: end.toISOString() };
  }

  return {
    quota,

    /** Bloqueia antes de chamar a IA quando o limite do mês acabou. */
    async assertAllowed(userId: UserId, feature: LimitedFeature) {
      const current = await quota(userId, feature);
      if (current.used >= current.limit) {
        throw new AppError(
          429,
          'AI_LIMIT_REACHED',
          `Você usou ${LIMITED[feature].message(current.limit)} do mês. O limite renova no próximo mês.`,
        );
      }
      return current;
    },

    /** Análise inicial: até `ONBOARDING_ATTEMPTS_PER_MONTH` tentativas no mês (com falhas). */
    async assertOnboardingAllowed(userId: UserId) {
      const { start, end } = monthWindow(clock());
      const attempts = await db.aiUsage.count({
        where: { userId, feature: 'ONBOARDING', createdAt: { gte: start, lt: end } },
      });
      if (attempts >= ONBOARDING_ATTEMPTS_PER_MONTH) {
        throw new AppError(
          429,
          'AI_LIMIT_REACHED',
          'Muitas tentativas de gerar a análise neste mês. Tente novamente no próximo mês.',
        );
      }
    },

    async record(
      userId: UserId,
      entry: {
        feature: AiFeature;
        provider: string;
        model: string;
        usage: LlmUsage;
        costMicros: number;
        success: boolean;
      },
    ) {
      await db.aiUsage.create({
        data: {
          userId,
          feature: entry.feature,
          provider: entry.provider,
          model: entry.model,
          inputTokens: entry.usage.inputTokens,
          outputTokens: entry.usage.outputTokens,
          cachedInputTokens: entry.usage.cachedInputTokens,
          estimatedCostMicros: entry.costMicros,
          success: entry.success,
        },
      });
    },
  };
}

export type AiUsageService = ReturnType<typeof createAiUsageService>;
