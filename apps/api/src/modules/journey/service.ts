import {
  canCompletePhase,
  computeProgress,
  JOURNEY_PHASE_LABELS,
  JOURNEY_PHASES,
  MARKETPLACE_ARTICLES,
  MARKETPLACE_LABELS,
  nextPhase,
  type TaskStatusUpdate,
} from '@mgai/shared';
import { dateField } from '../../lib/dates';
import { AppError } from '../../lib/errors';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import type { JourneyRecord, JourneyRepository } from './repository';
import { getTemplate } from './templates';

type JourneyTask = JourneyRecord['tasks'][number];

/** Próxima melhor ação (RN-04): primeira obrigatória pendente da fase atual, pela ordem. */
function nextAction(journey: JourneyRecord) {
  if (journey.completedAt) return { type: 'JOURNEY_COMPLETED' as const };
  const pending = journey.tasks
    .filter((t) => t.phase === journey.currentPhase && t.required)
    .filter((t) => t.status === 'TODO' || t.status === 'DOING')
    .sort((a, b) => a.order - b.order)[0];
  if (pending) {
    return { type: 'TASK' as const, task: { id: pending.id, title: pending.title } };
  }
  return { type: 'COMPLETE_PHASE' as const, phase: journey.currentPhase };
}

function summarize(journey: JourneyRecord) {
  return {
    id: journey.id,
    marketplace: journey.marketplace,
    currentPhase: journey.currentPhase,
    completed: journey.completedAt !== null,
    progress: computeProgress(journey.tasks).journey,
    nextAction: nextAction(journey),
  };
}

export type JourneySummary = ReturnType<typeof summarize>;

function phaseState(journey: JourneyRecord, index: number) {
  const current = JOURNEY_PHASES.indexOf(journey.currentPhase);
  if (journey.completedAt || index < current) return 'DONE' as const;
  return index === current ? ('CURRENT' as const) : ('UPCOMING' as const);
}

const toTask = (t: JourneyTask) => ({
  id: t.id,
  title: t.title,
  description: t.description,
  required: t.required,
  status: t.status,
  source: t.source,
});

const phaseLocked = () =>
  new AppError(409, 'PHASE_LOCKED', 'Esta fase já foi concluída e não pode mais ser alterada.');

export function createJourneyService(repo: JourneyRepository) {
  return {
    async list(userId: UserId) {
      return (await repo.list(userId)).map(summarize);
    },

    async detail(userId: UserId, journeyId: string) {
      const journey = requireFound(await repo.find(userId, journeyId));
      const template = getTemplate(journey.templateKey, journey.templateVersion);
      const { byPhase } = computeProgress(journey.tasks);
      return {
        ...summarize(journey),
        phases: JOURNEY_PHASES.map((phase, index) => {
          const content = template.phases[phase];
          return {
            phase,
            state: phaseState(journey, index),
            objective: content.objective,
            explanation: content.explanation,
            recommendations: content.recommendations,
            completionCriteria: content.completionCriteria,
            progress: byPhase[phase],
            tasks: journey.tasks.filter((t) => t.phase === phase).map(toTask),
          };
        }),
      };
    },

    /**
     * Marca, desmarca ou pula uma tarefa. Fases futuras podem ser adiantadas ("já fiz" —
     * RN-03.6); fases concluídas ficam travadas. Pular exige confirmação na interface.
     */
    async updateTask(
      userId: UserId,
      taskId: string,
      { status, dueDate, ...fields }: TaskStatusUpdate,
    ) {
      const task = requireFound(await repo.findTask(userId, taskId));
      const { journey } = task;
      const editsContent =
        fields.title !== undefined || fields.description !== undefined || dueDate !== undefined;
      if (editsContent && journey) {
        throw new AppError(
          409,
          'TASK_NOT_EDITABLE',
          'Tarefas da jornada não podem ser editadas, só marcadas.',
        );
      }
      if (journey && task.phase) {
        const locked =
          journey.completedAt !== null ||
          JOURNEY_PHASES.indexOf(task.phase) < JOURNEY_PHASES.indexOf(journey.currentPhase);
        if (locked) throw phaseLocked();
      }
      const completedSummary =
        status === 'DONE' && task.status !== 'DONE'
          ? `Tarefa concluída: ${task.title}${journey ? ` (${MARKETPLACE_LABELS[journey.marketplace]})` : ''}.`
          : null;
      requireAffected(
        await repo.updateTask(
          userId,
          taskId,
          { ...fields, status, dueDate: dateField(dueDate) },
          completedSummary,
        ),
      );
    },

    /** Conclui a fase atual quando os critérios são atendidos (RN-03.5). */
    async completePhase(userId: UserId, journeyId: string) {
      const journey = requireFound(await repo.find(userId, journeyId));
      if (journey.completedAt) {
        throw new AppError(409, 'JOURNEY_COMPLETED', 'Esta jornada já foi concluída.');
      }
      const phase = journey.currentPhase;
      if (!canCompletePhase(journey.tasks, phase)) {
        throw new AppError(
          409,
          'PHASE_NOT_READY',
          'Conclua ou pule todas as tarefas obrigatórias da fase antes de avançar.',
        );
      }
      const summary = `Fase ${JOURNEY_PHASE_LABELS[phase]} concluída ${MARKETPLACE_ARTICLES[journey.marketplace].in}.`;
      const advanced = await repo.advancePhase(userId, journeyId, phase, nextPhase(phase), summary);
      if (!advanced) {
        throw new AppError(409, 'PHASE_ALREADY_COMPLETED', 'Esta fase já foi concluída.');
      }
    },
  };
}

export type JourneyService = ReturnType<typeof createJourneyService>;
