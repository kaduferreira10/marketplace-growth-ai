import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

export function createActivityRepository(db: Database) {
  return {
    /** Página do histórico, da mais recente para a mais antiga (cursor = id da última recebida). */
    async page(userId: UserId, take: number, cursor?: string) {
      return db.activityLog.findMany({
        where: { userId },
        select: { id: true, type: true, summary: true, createdAt: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take,
        // O cursor também é filtrado por userId: id de outro usuário não encontra nada.
        ...(cursor ? { cursor: { id: cursor, userId }, skip: 1 } : {}),
      });
    },
  };
}
