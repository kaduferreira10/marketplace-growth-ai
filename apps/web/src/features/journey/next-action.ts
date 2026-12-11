import { JOURNEY_PHASE_LABELS, type JourneyPhase } from '@mgai/shared';

type Action =
  | { type: 'TASK'; task: { id: string; title: string } }
  | { type: 'COMPLETE_PHASE'; phase: JourneyPhase }
  | { type: 'JOURNEY_COMPLETED' };

/** Texto da próxima melhor ação (RN-04). */
export function nextActionText(action: Action) {
  switch (action.type) {
    case 'TASK':
      return action.task.title;
    case 'COMPLETE_PHASE':
      return `Concluir a fase ${JOURNEY_PHASE_LABELS[action.phase]} e avançar`;
    case 'JOURNEY_COMPLETED':
      return 'Jornada concluída. Parabéns!';
  }
}
