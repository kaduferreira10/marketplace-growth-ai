import { JOURNEY_PHASE_LABELS, MARKETPLACE_LABELS } from '@mgai/shared';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { nextActionText } from './next-action';
import { useJourneys } from './use-journeys';

/** Minha jornada: uma por marketplace (RN-03.1). */
export function JourneyPage() {
  const journeys = useJourneys();

  return (
    <>
      <PageHeader
        title="Minha jornada"
        description="Uma jornada para cada marketplace, em seis fases."
      />
      {journeys.isPending ? (
        <LoadingBlock />
      ) : journeys.isError ? (
        <ErrorBlock onRetry={() => journeys.refetch()} />
      ) : (
        <div className="space-y-4">
          {journeys.data.map((journey) => (
            <Link key={journey.id} to={`/jornada/${journey.id}`} className="block">
              <Card className="space-y-3 transition-colors hover:border-brand-500">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold">{MARKETPLACE_LABELS[journey.marketplace]}</h2>
                  <ChevronRight className="size-5 text-text-muted" aria-hidden="true" />
                </div>
                <div className="flex justify-between text-sm text-text-muted">
                  <span>
                    {journey.completed
                      ? 'Concluída'
                      : `Fase: ${JOURNEY_PHASE_LABELS[journey.currentPhase]}`}
                  </span>
                  <span>{journey.progress.percent}%</span>
                </div>
                <ProgressBar
                  percent={journey.progress.percent}
                  label={`Progresso ${MARKETPLACE_LABELS[journey.marketplace]}`}
                />
                <p className="text-sm">
                  <span className="text-text-muted">Próximo passo: </span>
                  {nextActionText(journey.nextAction)}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
