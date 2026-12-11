import type { PlanItemInput, PlanItemKind, PlanItemUpdate } from '@mgai/shared';
import { dateField, formatDateOnly } from '../../lib/dates';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { requireBusinessId } from '../business/require-business';
import { createPlanRepository } from './repository';

type PlanItem = NonNullable<Awaited<ReturnType<ReturnType<typeof createPlanRepository>['find']>>>;
const toDto = ({ targetDate, createdAt, ...item }: PlanItem) => ({
  ...item,
  targetDate: targetDate ? formatDateOnly(targetDate) : null,
  createdAt: createdAt.toISOString(),
});

/** Metas, investimentos e decisões (RN-10). */
export function createPlanService(db: Database) {
  const repo = createPlanRepository(db);
  const get = async (userId: UserId, id: string) =>
    toDto(requireFound(await repo.find(userId, id)));

  return {
    /** Lista com o total de investimento planejado comparado ao capital do diagnóstico. */
    async list(userId: UserId, kind?: PlanItemKind) {
      const [items, investmentTotalCents, capitalAvailableCents] = await Promise.all([
        repo.list(userId, kind),
        repo.investmentTotal(userId),
        repo.capitalAvailable(userId),
      ]);
      return { items: items.map(toDto), investmentTotalCents, capitalAvailableCents };
    },
    get,
    async create(userId: UserId, { kind, targetDate, ...data }: PlanItemInput) {
      const businessId = await requireBusinessId(db, userId);
      const { id } = await repo.create(userId, businessId, kind, {
        ...data,
        targetDate: dateField(targetDate),
      });
      return get(userId, id);
    },
    async update(userId: UserId, id: string, { targetDate, ...data }: PlanItemUpdate) {
      requireAffected(
        await repo.update(userId, id, { ...data, targetDate: dateField(targetDate) }),
      );
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) => requireAffected(await repo.remove(userId, id)),
  };
}
