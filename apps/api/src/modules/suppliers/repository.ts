import type { SupplierInput } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const fields = {
  id: true,
  name: true,
  contact: true,
  channel: true,
  notes: true,
  _count: { select: { products: true } },
} as const;

export function createSupplierRepository(db: Database) {
  return {
    async list(userId: UserId) {
      return db.supplier.findMany({ where: { userId }, select: fields, orderBy: { name: 'asc' } });
    },
    async find(userId: UserId, id: string) {
      return db.supplier.findFirst({ where: ownedBy(userId, id), select: fields });
    },
    async create(userId: UserId, businessId: string, data: SupplierInput) {
      return db.supplier.create({ data: { ...data, userId, businessId }, select: { id: true } });
    },
    async update(userId: UserId, id: string, data: SupplierInput) {
      return db.supplier.updateMany({ where: ownedBy(userId, id), data });
    },
    /** Produtos do fornecedor ficam sem fornecedor (onDelete: SetNull). */
    async remove(userId: UserId, id: string) {
      return db.supplier.deleteMany({ where: ownedBy(userId, id) });
    },
  };
}
