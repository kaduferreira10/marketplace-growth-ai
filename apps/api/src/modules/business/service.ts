import type { BusinessUpdate } from '@mgai/shared';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import type { createBusinessRepository } from './repository';

export function createBusinessService(repo: ReturnType<typeof createBusinessRepository>) {
  const get = async (userId: UserId) => {
    return requireFound(await repo.find(userId));
  };
  return {
    get,
    async update(userId: UserId, data: BusinessUpdate) {
      requireAffected(await repo.update(userId, data));
      return get(userId);
    },
  };
}
