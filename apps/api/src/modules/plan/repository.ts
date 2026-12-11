import type { PlanItemKind, PlanItemStatus } from '@mgai/shared';
import type { Prisma } from '../../generated/prisma/client';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const fields = {
  id: true,
  kind: true,
  title: true,
  description: true,
  amountCents: true,
  targetDate: true,
  status: true,
  createdAt: true,
} as const;

type PlanItemData = {
  title?: string;
  description?: string | null;
  amountCents?: number | null;
  targetDate?: Date | null;
  status?: PlanItemStatus;
};

export function createPlanRepository(db: Database) {
  return {
    async list(userId: UserId, kind?: PlanItemKind) {
      return db.planItem.findMany({
        where: { userId, ...(kind ? { kind } : {}) },
        select: fields,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      });
    },
    async find(userId: UserId, id: string) {
      return db.planItem.findFirst({ where: ownedBy(userId, id), select: fields });
    },
    async capitalAvailable(userId: UserId) {
      const profile = await db.entrepreneurProfile.findUnique({
        where: { userId },
        select: { capitalAvailableCents: true },
      });
      return profile?.capitalAvailableCents ?? null;
    },
    /** Total planejado em investimentos não cancelados (RN-10.3). */
    async investmentTotal(userId: UserId) {
      const result = await db.planItem.aggregate({
        where: { userId, kind: 'INVESTMENT', status: { not: 'CANCELED' } },
        _sum: { amountCents: true },
      });
      return result._sum.amountCents ?? 0;
    },
    /** Cria o item; decisões também entram no histórico (RN-12) na mesma transação. */
    async create(
      userId: UserId,
      businessId: string,
      kind: PlanItemKind,
      data: PlanItemData & { title: string },
    ) {
      return db.$transaction(async (tx) => {
        const item = await tx.planItem.create({
          data: { ...data, kind, userId, businessId } satisfies Prisma.PlanItemUncheckedCreateInput,
          select: { id: true, title: true },
        });
        if (kind === 'DECISION') {
          await tx.activityLog.create({
            data: {
              userId,
              type: 'DECISION_RECORDED',
              entityType: 'PlanItem',
              entityId: item.id,
              summary: `Decisão registrada: ${item.title}.`,
            },
          });
        }
        return item;
      });
    },
    async update(userId: UserId, id: string, data: PlanItemData) {
      return db.planItem.updateMany({ where: ownedBy(userId, id), data });
    },
    async remove(userId: UserId, id: string) {
      return db.planItem.deleteMany({ where: ownedBy(userId, id) });
    },
  };
}
