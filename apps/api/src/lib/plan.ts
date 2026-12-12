import type { Plan, SubscriptionStatus } from '../generated/prisma/enums';

/** Plano vigente (RN-11.6): Pro só se ativo e dentro da validade; senão, Gratuito. */
export function effectivePlan(
  sub: { plan: Plan; status: SubscriptionStatus; endsAt: Date | null } | null,
  now: Date,
): Plan {
  return sub?.plan === 'PRO' && sub.status === 'ACTIVE' && (!sub.endsAt || sub.endsAt > now)
    ? 'PRO'
    : 'FREE';
}
