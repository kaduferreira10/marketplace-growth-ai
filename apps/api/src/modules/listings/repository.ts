import type { ListingContent, ListingUpdate, Marketplace } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const summaryFields = {
  id: true,
  marketplace: true,
  title: true,
  version: true,
  updatedAt: true,
  product: { select: { id: true, name: true } },
} as const;
const fields = {
  ...summaryFields,
  titleOptions: true,
  description: true,
  features: true,
  benefits: true,
  sellingPoints: true,
  keywords: true,
  differentiation: true,
  createdAt: true,
} as const;

export function createListingRepository(db: Database) {
  return {
    async list(userId: UserId, productId?: string) {
      return db.listing.findMany({
        where: { userId, ...(productId ? { productId } : {}) },
        select: summaryFields,
        orderBy: { createdAt: 'desc' },
      });
    },
    async find(userId: UserId, id: string) {
      return db.listing.findFirst({ where: ownedBy(userId, id), select: fields });
    },

    /**
     * Grava uma nova versão (RN-09.5): versão = maior do mesmo produto e marketplace + 1.
     * A linha do produto fica travada para duas gerações simultâneas não repetirem a versão.
     */
    async createVersion(
      userId: UserId,
      product: { id: string; name: string },
      marketplace: Marketplace,
      content: ListingContent,
    ) {
      return db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${product.id} AND "userId" = ${userId} FOR UPDATE`;
        const last = await tx.listing.findFirst({
          where: { userId, productId: product.id, marketplace },
          select: { version: true },
          orderBy: { version: 'desc' },
        });
        const version = (last?.version ?? 0) + 1;
        const listing = await tx.listing.create({
          data: {
            ...content,
            userId,
            productId: product.id,
            marketplace,
            title: content.titleOptions[0]!,
            version,
          },
          select: { id: true },
        });
        await tx.activityLog.create({
          data: {
            userId,
            type: 'LISTING_GENERATED',
            entityType: 'Listing',
            entityId: listing.id,
            summary: `Anúncio gerado: ${product.name} (versão ${version}).`,
          },
        });
        return listing;
      });
    },

    async update(userId: UserId, id: string, data: ListingUpdate) {
      return db.listing.updateMany({ where: ownedBy(userId, id), data });
    },
    async remove(userId: UserId, id: string) {
      return db.listing.deleteMany({ where: ownedBy(userId, id) });
    },
  };
}
