import type { Marketplace } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const fields = {
  id: true,
  marketplace: true,
  name: true,
  percentFeeBps: true,
  fixedFeeCents: true,
  sourceDescription: true,
  sourceUrl: true,
  verifiedAt: true,
  notes: true,
} as const;

export type FeeProfileData = {
  marketplace: Marketplace;
  name: string;
  percentFeeBps: number;
  fixedFeeCents: number;
  sourceDescription: string;
  sourceUrl?: string | null;
  verifiedAt: Date;
  notes?: string | null;
};

export function createFeeProfileRepository(db: Database) {
  return {
    async list(userId: UserId) {
      return db.feeProfile.findMany({
        where: { userId },
        select: fields,
        orderBy: [{ marketplace: 'asc' }, { name: 'asc' }],
      });
    },
    async find(userId: UserId, id: string) {
      return db.feeProfile.findFirst({ where: ownedBy(userId, id), select: fields });
    },
    async create(userId: UserId, data: FeeProfileData) {
      return db.feeProfile.create({ data: { ...data, userId }, select: { id: true } });
    },
    async update(userId: UserId, id: string, data: FeeProfileData) {
      return db.feeProfile.updateMany({ where: ownedBy(userId, id), data });
    },
    async remove(userId: UserId, id: string) {
      return db.feeProfile.deleteMany({ where: ownedBy(userId, id) });
    },
  };
}
