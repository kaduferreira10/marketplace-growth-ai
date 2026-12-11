import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';
import { createActivityRepository } from './repository';

export const ACTIVITY_PAGE_SIZE = 20;

/** Histórico completo de "Meu negócio" (RN-12.2), em páginas. */
export function createActivityService(db: Database) {
  const repo = createActivityRepository(db);
  return {
    async page(userId: UserId, cursor?: string) {
      const rows = await repo.page(userId, ACTIVITY_PAGE_SIZE + 1, cursor);
      const items = rows.slice(0, ACTIVITY_PAGE_SIZE).map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      }));
      const nextCursor = rows.length > ACTIVITY_PAGE_SIZE ? items.at(-1)!.id : null;
      return { items, nextCursor };
    },
  };
}
