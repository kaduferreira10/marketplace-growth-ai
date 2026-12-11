import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const fields = {
  id: true,
  title: true,
  description: true,
  status: true,
  required: true,
  phase: true,
  dueDate: true,
  createdAt: true,
  journey: { select: { id: true, marketplace: true } },
} as const;

export function createTaskRepository(db: Database) {
  return {
    /** Avulsas do usuário. */
    async listStandalone(userId: UserId) {
      return db.task.findMany({
        where: { userId, journeyId: null },
        select: fields,
        orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
      });
    },
    /** Tarefas da fase atual de cada jornada em andamento. */
    async listCurrentJourneyTasks(userId: UserId) {
      const journeys = await db.journey.findMany({
        where: { userId, completedAt: null },
        select: { id: true, currentPhase: true },
      });
      if (journeys.length === 0) return [];
      return db.task.findMany({
        where: {
          userId,
          OR: journeys.map((j) => ({ journeyId: j.id, phase: j.currentPhase })),
        },
        select: fields,
        orderBy: [{ journey: { marketplace: 'asc' } }, { order: 'asc' }],
      });
    },
    async find(userId: UserId, id: string) {
      return db.task.findFirst({ where: ownedBy(userId, id), select: fields });
    },
    async create(
      userId: UserId,
      data: { title: string; description?: string | null; dueDate?: Date | null },
      source: 'USER' | 'AI' = 'USER',
    ) {
      return db.task.create({ data: { ...data, userId, source }, select: { id: true } });
    },
    /** Só tarefas avulsas podem ser excluídas; as da jornada podem ser puladas. */
    async removeStandalone(userId: UserId, id: string) {
      return db.task.deleteMany({ where: { ...ownedBy(userId, id), journeyId: null } });
    },
  };
}
