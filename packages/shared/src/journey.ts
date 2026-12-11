import { z } from 'zod';

/** Fases da jornada, nesta ordem (RN-03.2). */
export const JOURNEY_PHASES = [
  'DISCOVERY',
  'PLANNING',
  'BUILDING',
  'LAUNCH',
  'OPTIMIZATION',
  'GROWTH',
] as const;

export type JourneyPhase = (typeof JOURNEY_PHASES)[number];

export const JOURNEY_PHASE_LABELS: Record<JourneyPhase, string> = {
  DISCOVERY: 'Descoberta',
  PLANNING: 'Planejamento',
  BUILDING: 'Construção',
  LAUNCH: 'Lançamento',
  OPTIMIZATION: 'Otimização',
  GROWTH: 'Crescimento',
};

export const TASK_STATUSES = ['TODO', 'DOING', 'DONE', 'SKIPPED'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/**
 * Alteração de tarefa. Status: pendente, feita ou pulada (DOING fica para depois).
 * Título, descrição e prazo só podem mudar em tarefas avulsas criadas pelo usuário.
 */
export const taskStatusUpdateSchema = z
  .object({
    status: z.enum(['TODO', 'DONE', 'SKIPPED'], { error: 'Status inválido.' }),
    title: z
      .string()
      .trim()
      .min(1, 'Informe título.')
      .max(120, 'Título: use no máximo 120 caracteres.'),
    description: z
      .string()
      .trim()
      .max(1000, 'Descrição: use no máximo 1000 caracteres.')
      .transform((v) => (v === '' ? null : v))
      .nullable(),
    dueDate: z.iso.date('Data inválida.').nullable(),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nada para alterar.');
export type TaskStatusUpdate = z.infer<typeof taskStatusUpdateSchema>;

/** Tarefa obrigatória resolvida: concluída ou pulada com confirmação (RN-03.5). */
export function isResolved(status: TaskStatus): boolean {
  return status === 'DONE' || status === 'SKIPPED';
}

export interface ProgressTask {
  phase: JourneyPhase | null;
  required: boolean;
  status: TaskStatus;
}

export interface Progress {
  resolved: number;
  total: number;
  /** 0 a 100, inteiro. Sem tarefas obrigatórias: 100. */
  percent: number;
}

function progressOf(tasks: ProgressTask[]): Progress {
  const required = tasks.filter((t) => t.required);
  const resolved = required.filter((t) => isResolved(t.status)).length;
  const total = required.length;
  return { resolved, total, percent: total === 0 ? 100 : Math.floor((resolved / total) * 100) };
}

/**
 * Progresso (RN-03.4): só tarefas obrigatórias contam. Progresso da jornada = média das fases
 * ponderada pelo número de tarefas obrigatórias, ou seja, resolvidas ÷ total da jornada.
 */
export function computeProgress(tasks: ProgressTask[]) {
  const byPhase = Object.fromEntries(
    JOURNEY_PHASES.map((phase) => [phase, progressOf(tasks.filter((t) => t.phase === phase))]),
  ) as Record<JourneyPhase, Progress>;
  return { journey: progressOf(tasks.filter((t) => t.phase !== null)), byPhase };
}

/** A fase pode ser concluída quando todas as obrigatórias estão resolvidas (RN-03.5). */
export function canCompletePhase(tasks: ProgressTask[], phase: JourneyPhase): boolean {
  return tasks.filter((t) => t.phase === phase && t.required).every((t) => isResolved(t.status));
}

export function nextPhase(phase: JourneyPhase): JourneyPhase | null {
  return JOURNEY_PHASES[JOURNEY_PHASES.indexOf(phase) + 1] ?? null;
}
