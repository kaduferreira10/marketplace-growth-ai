import { JOURNEY_PHASE_LABELS, MARKETPLACE_LABELS, type JourneyPhase } from '@mgai/shared';
import { Check, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TaskItem } from './TaskItem';
import {
  useCompletePhase,
  useJourney,
  useUpdateTask,
  type JourneyDetail,
  type JourneyPhaseDetail,
} from './use-journeys';

export function JourneyDetailPage() {
  const { id = '' } = useParams();
  const journey = useJourney(id);

  return (
    <>
      <Link
        to="/jornada"
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-text-muted"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Minha jornada
      </Link>
      {journey.isPending ? (
        <LoadingBlock />
      ) : journey.isError ? (
        <ErrorBlock onRetry={() => journey.refetch()} />
      ) : journey.data === null ? (
        <Navigate to="/jornada" replace />
      ) : (
        // Ao avançar de fase, a tela abre na nova fase atual.
        <JourneyView key={journey.data.currentPhase} journey={journey.data} />
      )}
    </>
  );
}

function JourneyView({ journey }: { journey: JourneyDetail }) {
  const [selected, setSelected] = useState<JourneyPhase>(journey.currentPhase);
  const phase = journey.phases.find((p) => p.phase === selected)!;
  const label = MARKETPLACE_LABELS[journey.marketplace];

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">Jornada {label}</h1>
        <div className="flex justify-between text-sm text-text-muted">
          <span>{journey.completed ? 'Jornada concluída' : 'Progresso da jornada'}</span>
          <span>{journey.progress.percent}%</span>
        </div>
        <ProgressBar percent={journey.progress.percent} label={`Progresso da jornada ${label}`} />
      </header>

      <nav aria-label="Fases" className="relative -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ol className="flex gap-2 md:flex-wrap">
          {journey.phases.map((p, index) => {
            const active = p.phase === selected;
            return (
              <li key={p.phase} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setSelected(p.phase)}
                  aria-pressed={active}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-medium ${
                    active
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : p.state === 'CURRENT'
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-border bg-surface text-text-muted'
                  }`}
                >
                  {p.state === 'DONE' ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">{index + 1}</span>
                  )}
                  {JOURNEY_PHASE_LABELS[p.phase]}
                  <span className="sr-only">
                    {p.state === 'DONE' ? '(concluída)' : p.state === 'CURRENT' ? '(atual)' : ''}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <PhaseView key={phase.phase} journeyId={journey.id} phase={phase} />
    </div>
  );
}

function PhaseView({ journeyId, phase }: { journeyId: string; phase: JourneyPhaseDetail }) {
  const updateTask = useUpdateTask();
  const completePhase = useCompletePhase();
  const [error, setError] = useState<string | null>(null);
  const locked = phase.state === 'DONE';
  const ready = phase.progress.resolved === phase.progress.total;

  function changeTask(id: string, status: 'TODO' | 'DONE' | 'SKIPPED') {
    setError(null);
    updateTask.mutate({ id, status }, { onError: (e) => setError(e.message) });
  }

  function finishPhase() {
    setError(null);
    completePhase.mutate(journeyId, {
      onSuccess: () => window.scrollTo({ top: 0 }),
      onError: (e) => setError(e.message),
    });
  }

  return (
    <section className="space-y-4" aria-labelledby="phase-title">
      <Card className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="phase-title" className="text-lg font-semibold">
            {JOURNEY_PHASE_LABELS[phase.phase]}
          </h2>
          <span className="shrink-0 text-sm text-text-muted">
            {phase.state === 'DONE'
              ? 'Concluída'
              : phase.state === 'CURRENT'
                ? 'Fase atual'
                : 'Próximas fases'}
          </span>
        </div>
        <p className="text-sm font-medium">{phase.objective}</p>
        <p className="text-sm text-text-muted">{phase.explanation}</p>
      </Card>

      {phase.state === 'UPCOMING' && (
        <Alert tone="info">
          Você ainda não chegou nesta fase. Se já fez alguma destas tarefas, pode marcá-la agora.
        </Alert>
      )}

      <Card className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">Tarefas</h3>
          <span className="text-sm text-text-muted">
            {phase.progress.resolved} de {phase.progress.total} obrigatórias
          </span>
        </div>
        <ProgressBar percent={phase.progress.percent} label="Progresso da fase" />
        <ul className="divide-y divide-border">
          {phase.tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              locked={locked}
              pending={updateTask.isPending && updateTask.variables?.id === task.id}
              onChange={(status) => changeTask(task.id, status)}
            />
          ))}
        </ul>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}

      {phase.state === 'CURRENT' && (
        <Card className="space-y-3">
          <h3 className="font-semibold">Para concluir esta fase</h3>
          <p className="text-sm text-text-muted">{phase.completionCriteria}</p>
          <Button
            className="w-full"
            disabled={!ready || completePhase.isPending}
            onClick={finishPhase}
          >
            {completePhase.isPending
              ? 'Concluindo…'
              : ready
                ? 'Concluir fase e avançar'
                : 'Conclua as tarefas obrigatórias para avançar'}
          </Button>
        </Card>
      )}

      <Card className="space-y-2">
        <h3 className="font-semibold">Recomendações</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-text-muted">
          {phase.recommendations.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
