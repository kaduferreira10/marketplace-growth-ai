import type { UserId } from '../../lib/user-scope';
import type { createDashboardRepository } from './repository';

const RECENT_ACTIVITIES = 5;

export function createDashboardService(repo: ReturnType<typeof createDashboardRepository>) {
  return {
    /** Resumo do Início. `business` é null enquanto o diagnóstico não foi concluído. */
    async get(userId: UserId) {
      const [business, activities] = await Promise.all([
        repo.findBusiness(userId),
        repo.recentActivities(userId, RECENT_ACTIVITIES),
      ]);
      return {
        business: business ? { name: business.name } : null,
        journeys: business?.journeys ?? [],
        activities: activities.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
      };
    },
  };
}
