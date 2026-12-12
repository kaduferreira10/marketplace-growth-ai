import { effectivePlan } from '../../lib/plan';
import type { SessionUser } from '../../middleware/session';
import type { createMeRepository } from './repository';

export function createMeService(repo: ReturnType<typeof createMeRepository>) {
  return {
    /** Dados básicos do usuário autenticado e o plano vigente (Pro expirado conta como Gratuito). */
    async getMe(user: SessionUser) {
      const [subscription, diagnosticCompleted] = await Promise.all([
        repo.findPlan(user.id),
        repo.isDiagnosticCompleted(user.id),
      ]);
      const plan = effectivePlan(subscription, new Date());
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        plan,
        /** Validade do Pro (null: Gratuito ou Pro sem data de fim). */
        planEndsAt: plan === 'PRO' ? (subscription?.endsAt?.toISOString() ?? null) : null,
        /** Sem diagnóstico concluído, a interface leva ao diagnóstico (RN-02.1). */
        diagnosticCompleted,
      };
    },
  };
}
