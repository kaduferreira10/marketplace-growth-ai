import type { Plan } from '../../generated/prisma/enums';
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
      const isActivePro =
        subscription?.plan === 'PRO' &&
        subscription.status === 'ACTIVE' &&
        (!subscription.endsAt || subscription.endsAt > new Date());
      const plan: Plan = isActivePro ? 'PRO' : 'FREE';
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        plan,
        /** Sem diagnóstico concluído, a interface leva ao diagnóstico (RN-02.1). */
        diagnosticCompleted,
      };
    },
  };
}
