import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

export function createDashboardRepository(db: Database) {
  return {
    async findBusiness(userId: UserId) {
      return db.business.findUnique({
        where: { userId },
        select: {
          name: true,
          journeys: {
            where: { userId },
            select: { id: true, marketplace: true, currentPhase: true, completedAt: true },
            // Ordem do enum: Shopee, Mercado Livre.
            orderBy: { marketplace: 'asc' },
          },
        },
      });
    },

    async recentActivities(userId: UserId, take: number) {
      return db.activityLog.findMany({
        where: { userId },
        select: { id: true, type: true, summary: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take,
      });
    },
  };
}
