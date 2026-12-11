import type { ProductInput } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const fields = {
  id: true,
  name: true,
  description: true,
  status: true,
  costCents: true,
  supplier: { select: { id: true, name: true } },
  updatedAt: true,
} as const;

export function createProductRepository(db: Database) {
  return {
    async list(userId: UserId) {
      return db.product.findMany({
        where: { userId },
        select: fields,
        orderBy: { createdAt: 'desc' },
      });
    },
    async find(userId: UserId, id: string) {
      return db.product.findFirst({ where: ownedBy(userId, id), select: fields });
    },
    async supplierExists(userId: UserId, supplierId: string) {
      return (await db.supplier.count({ where: ownedBy(userId, supplierId) })) > 0;
    },
    /** Cria o produto e registra a atividade (RN-12) na mesma transação. */
    async create(userId: UserId, businessId: string, data: ProductInput) {
      return db.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: { ...data, userId, businessId },
          select: { id: true, name: true },
        });
        await tx.activityLog.create({
          data: {
            userId,
            type: 'PRODUCT_CREATED',
            entityType: 'Product',
            entityId: product.id,
            summary: `Produto cadastrado: ${product.name}.`,
          },
        });
        return product;
      });
    },
    async update(userId: UserId, id: string, data: ProductInput) {
      return db.product.updateMany({ where: ownedBy(userId, id), data });
    },
    async remove(userId: UserId, id: string) {
      return db.product.deleteMany({ where: ownedBy(userId, id) });
    },
  };
}
