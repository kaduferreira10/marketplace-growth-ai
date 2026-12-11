import { JOURNEY_PHASE_LABELS, JOURNEY_PHASES, MARKETPLACE_LABELS } from '@mgai/shared';
import { Check } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { useDashboard } from '../dashboard/use-dashboard';

/** Minha jornada: uma por marketplace (RN-03.1). Tarefas de cada fase chegam na Etapa 5. */
export function JourneyPage() {
  const dashboard = useDashboard();

  return (
    <>
      <PageHeader
        title="Minha jornada"
        description="Uma jornada para cada marketplace, em seis fases."
      />
      {dashboard.isPending ? (
        <LoadingBlock />
      ) : dashboard.isError ? (
        <ErrorBlock onRetry={() => dashboard.refetch()} />
      ) : (
        <div className="space-y-4">
          {dashboard.data.journeys.map((journey) => {
            const currentIndex = JOURNEY_PHASES.indexOf(journey.currentPhase);
            return (
              <Card key={journey.id} className="space-y-4">
                <h2 className="font-semibold">{MARKETPLACE_LABELS[journey.marketplace]}</h2>
                <ol className="space-y-2">
                  {JOURNEY_PHASES.map((phase, index) => {
                    const done = index < currentIndex;
                    const current = index === currentIndex;
                    return (
                      <li
                        key={phase}
                        aria-current={current ? 'step' : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                          current ? 'bg-brand-50 font-semibold text-brand-700' : 'text-text-muted'
                        }`}
                      >
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
                            done || current
                              ? 'bg-brand-600 text-white'
                              : 'border border-border bg-surface'
                          }`}
                          aria-hidden="true"
                        >
                          {done ? <Check className="size-4" /> : index + 1}
                        </span>
                        {JOURNEY_PHASE_LABELS[phase]}
                        {current && <span className="ml-auto text-xs">Fase atual</span>}
                      </li>
                    );
                  })}
                </ol>
                <p className="text-sm text-text-muted">
                  As tarefas e orientações de cada fase serão liberadas em breve.
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
