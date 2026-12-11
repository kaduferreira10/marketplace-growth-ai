import type { TaskStatus } from '@mgai/shared';
import type { JourneyPhase } from '../../generated/prisma/enums';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

const journeyFields = {
  id: true,
  marketplace: true,
  currentPhase: true,
  completedAt: true,
  templateKey: true,
  templateVersion: true,
} as const;

/** Campos editáveis só em tarefas avulsas. */
export type TaskFields = { title?: string; description?: string | null; dueDate?: Date | null };

const taskFields = {
  id: true,
  phase: true,
  title: true,
  description: true,
  required: true,
  status: true,
  order: true,
  source: true,
  dueDate: true,
} as const;

export function createJourneyRepository(db: Database) {
  return {
    async list(userId: UserId) {
      return db.journey.findMany({
        where: { userId },
        select: {
          ...journeyFields,
          tasks: { where: { userId }, select: taskFields, orderBy: { order: 'asc' } },
        },
        orderBy: { marketplace: 'asc' },
      });
    },

    async find(userId: UserId, journeyId: string) {
      return db.journey.findFirst({
        where: ownedBy(userId, journeyId),
        select: {
          ...journeyFields,
          tasks: { where: { userId }, select: taskFields, orderBy: { order: 'asc' } },
        },
      });
    },

    async findTask(userId: UserId, taskId: string) {
      return db.task.findFirst({
        where: ownedBy(userId, taskId),
        select: {
          ...taskFields,
          journey: { select: { marketplace: true, currentPhase: true, completedAt: true } },
        },
      });
    },

    /** Altera a tarefa; ao concluir, registra a atividade na mesma transação. */
    async updateTask(
      userId: UserId,
      taskId: string,
      { status, ...fields }: TaskFields & { status?: TaskStatus },
      completedSummary: string | null,
    ) {
      return db.$transaction(async (tx) => {
        const updated = await tx.task.updateMany({
          where: ownedBy(userId, taskId),
          data: {
            ...fields,
            ...(status ? { status, completedAt: status === 'DONE' ? new Date() : null } : {}),
          },
        });
        if (updated.count > 0 && completedSummary) {
          await tx.activityLog.create({
            data: {
              userId,
              type: 'TASK_COMPLETED',
              entityType: 'Task',
              entityId: taskId,
              summary: completedSummary,
            },
          });
        }
        return updated;
      });
    },

    /**
     * Avança a fase só se a jornada ainda estiver na fase esperada (evita avançar duas vezes
     * com cliques repetidos). Retorna false se outra requisição já avançou.
     */
    async advancePhase(
      userId: UserId,
      journeyId: string,
      from: JourneyPhase,
      to: JourneyPhase | null,
      summary: string,
    ) {
      return db.$transaction(async (tx) => {
        const updated = await tx.journey.updateMany({
          where: { ...ownedBy(userId, journeyId), currentPhase: from, completedAt: null },
          data: to ? { currentPhase: to } : { completedAt: new Date() },
        });
        if (updated.count === 0) return false;
        await tx.activityLog.create({
          data: {
            userId,
            type: 'PHASE_COMPLETED',
            entityType: 'Journey',
            entityId: journeyId,
            summary,
          },
        });
        return true;
      });
    },
  };
}
export type JourneyRepository = ReturnType<typeof createJourneyRepository>;
export type JourneyRecord = NonNullable<Awaited<ReturnType<JourneyRepository['find']>>>;
