import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

/**
 * Todos os dados do usuário para exportação (RN-13.2), sempre filtrados pelo `userId`.
 * Ficam de fora sessões e credenciais (hash da senha): segredos não são exportados.
 */
export function createAccountRepository(db: Database) {
  return {
    async exportData(userId: UserId) {
      const where = { userId };
      const omitUser = { userId: true } as const;
      const [
        user,
        subscription,
        profile,
        business,
        journeys,
        tasks,
        planItems,
        products,
        suppliers,
        feeProfiles,
        listings,
        conversations,
        activities,
        aiUsage,
      ] = await Promise.all([
        db.user.findUnique({
          where: { id: userId },
          select: {
            name: true,
            email: true,
            emailVerified: true,
            termsAcceptedAt: true,
            createdAt: true,
          },
        }),
        db.subscription.findUnique({ where, omit: { ...omitUser, id: true } }),
        db.entrepreneurProfile.findUnique({ where, omit: omitUser }),
        db.business.findUnique({ where, omit: omitUser }),
        db.journey.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.task.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.planItem.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.product.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.supplier.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.feeProfile.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.listing.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.conversation.findMany({
          where,
          omit: omitUser,
          include: {
            messages: { where, omit: omitUser, orderBy: { createdAt: 'asc' } },
          },
          orderBy: { createdAt: 'asc' },
        }),
        db.activityLog.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
        db.aiUsage.findMany({ where, omit: omitUser, orderBy: { createdAt: 'asc' } }),
      ]);
      return {
        user,
        subscription,
        profile,
        business,
        journeys,
        tasks,
        planItems,
        products,
        suppliers,
        feeProfiles,
        listings,
        conversations,
        activities,
        aiUsage,
      };
    },
  };
}
