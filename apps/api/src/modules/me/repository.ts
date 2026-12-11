import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

export function createMeRepository(db: Database) {
  return {
    async findPlan(userId: UserId) {
      return db.subscription.findUnique({
        where: { userId },
        select: { plan: true, status: true, endsAt: true },
      });
    },

    async isDiagnosticCompleted(userId: UserId) {
      const profile = await db.entrepreneurProfile.findUnique({
        where: { userId },
        select: { completedAt: true },
      });
      return Boolean(profile?.completedAt);
    },
  };
}
