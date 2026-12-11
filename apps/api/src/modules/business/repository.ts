import type { BusinessUpdate } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

export function createBusinessRepository(db: Database) {
  return {
    async find(userId: UserId) {
      return db.business.findUnique({
        where: { userId },
        select: { name: true, description: true, niche: true },
      });
    },

    async update(userId: UserId, data: BusinessUpdate) {
      return db.business.updateMany({ where: { userId }, data });
    },
  };
}
