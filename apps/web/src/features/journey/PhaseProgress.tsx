import { JOURNEY_PHASE_LABELS, JOURNEY_PHASES, type JourneyPhase } from '@mgai/shared';

/** Seis fases da jornada, com a atual destacada (RN-03.2). */
export function PhaseProgress({ current }: { current: JourneyPhase }) {
  const currentIndex = JOURNEY_PHASES.indexOf(current);
  return (
    <ol className="grid grid-cols-6 gap-1" aria-label="Fases da jornada">
      {JOURNEY_PHASES.map((phase, index) => (
        <li key={phase} className="space-y-1">
          <div
            className={`h-1.5 rounded-full ${index <= currentIndex ? 'bg-brand-600' : 'bg-border'}`}
            aria-hidden="true"
          />
          <span className="sr-only">
            {JOURNEY_PHASE_LABELS[phase]}
            {index === currentIndex ? ' (fase atual)' : index < currentIndex ? ' (concluída)' : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}
