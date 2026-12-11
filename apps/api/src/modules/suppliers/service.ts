import type { SupplierInput } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { requireBusinessId } from '../business/require-business';
import { createSupplierRepository } from './repository';

type Supplier = NonNullable<
  Awaited<ReturnType<ReturnType<typeof createSupplierRepository>['find']>>
>;
const toDto = ({ _count, ...s }: Supplier) => ({ ...s, productCount: _count.products });

export function createSupplierService(db: Database) {
  const repo = createSupplierRepository(db);
  const get = async (userId: UserId, id: string) =>
    toDto(requireFound(await repo.find(userId, id)));
  return {
    list: async (userId: UserId) => (await repo.list(userId)).map(toDto),
    get,
    async create(userId: UserId, data: SupplierInput) {
      const { id } = await repo.create(userId, await requireBusinessId(db, userId), data);
      return get(userId, id);
    },
    async update(userId: UserId, id: string, data: SupplierInput) {
      requireAffected(await repo.update(userId, id, data));
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) => requireAffected(await repo.remove(userId, id)),
  };
}
