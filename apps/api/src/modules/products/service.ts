import type { ProductInput } from '@mgai/shared';
import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { requireBusinessId } from '../business/require-business';
import { createProductRepository } from './repository';

type Product = NonNullable<Awaited<ReturnType<ReturnType<typeof createProductRepository>['find']>>>;
const toDto = ({ updatedAt, ...p }: Product) => ({ ...p, updatedAt: updatedAt.toISOString() });

export function createProductService(db: Database) {
  const repo = createProductRepository(db);
  const get = async (userId: UserId, id: string) =>
    toDto(requireFound(await repo.find(userId, id)));

  /** O fornecedor precisa ser do próprio usuário (mesma resposta se não existir). */
  async function checkSupplier(userId: UserId, supplierId: string | null | undefined) {
    if (supplierId && !(await repo.supplierExists(userId, supplierId))) {
      throw new AppError(400, 'INVALID_SUPPLIER', 'Fornecedor não encontrado.');
    }
  }

  return {
    list: async (userId: UserId) => (await repo.list(userId)).map(toDto),
    get,
    async create(userId: UserId, data: ProductInput) {
      const businessId = await requireBusinessId(db, userId);
      await checkSupplier(userId, data.supplierId);
      const { id } = await repo.create(userId, businessId, data);
      return get(userId, id);
    },
    async update(userId: UserId, id: string, data: ProductInput) {
      await checkSupplier(userId, data.supplierId);
      requireAffected(await repo.update(userId, id, data));
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) => requireAffected(await repo.remove(userId, id)),
  };
}
