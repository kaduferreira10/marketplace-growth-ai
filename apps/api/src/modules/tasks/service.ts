import type { TaskInput, TaskScope } from '@mgai/shared';
import { dateField, formatDateOnly } from '../../lib/dates';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { createTaskRepository } from './repository';

type Task = NonNullable<Awaited<ReturnType<ReturnType<typeof createTaskRepository>['find']>>>;
const toDto = ({ dueDate, createdAt, ...t }: Task) => ({
  ...t,
  dueDate: dueDate ? formatDateOnly(dueDate) : null,
  createdAt: createdAt.toISOString(),
});

/** Quadro de tarefas do planejador (RN-10.1): avulsas e da fase atual das jornadas. */
export function createTaskService(db: Database) {
  const repo = createTaskRepository(db);
  const get = async (userId: UserId, id: string) =>
    toDto(requireFound(await repo.find(userId, id)));
  return {
    async list(userId: UserId, scope: TaskScope) {
      const [standalone, journey] = await Promise.all([
        scope === 'JOURNEY' ? [] : repo.listStandalone(userId),
        scope === 'USER' ? [] : repo.listCurrentJourneyTasks(userId),
      ]);
      return [...standalone, ...journey].map(toDto);
    },
    get,
    /** `source: 'AI'` = tarefa proposta pelo estrategista e confirmada pelo usuário (RN-03.9). */
    async create(userId: UserId, { dueDate, ...data }: TaskInput, source: 'USER' | 'AI' = 'USER') {
      const { id } = await repo.create(userId, { ...data, dueDate: dateField(dueDate) }, source);
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) =>
      requireAffected(await repo.removeStandalone(userId, id)),
  };
}
