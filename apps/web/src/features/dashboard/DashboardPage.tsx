import { JOURNEY_PHASE_LABELS, MARKETPLACE_LABELS } from '@mgai/shared';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { ButtonLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { useCurrentUser } from '../auth/use-me';
import { VerifyEmailBanner } from '../auth/VerifyEmailBanner';
import { InitialAnalysisCard } from './InitialAnalysisCard';
import { nextActionText } from '../journey/next-action';
import { useDashboard, type Dashboard } from './use-dashboard';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Próxima melhor ação da jornada mais atrasada (RN-04.2). */
function NextActionCard({ dashboard }: { dashboard: Dashboard }) {
  const journey = dashboard.journeys.find((j) => j.id === dashboard.highlightedJourneyId);
  if (!journey) {
    return (
      <Card className="space-y-1">
        <h2 className="font-semibold">Jornadas concluídas</h2>
        <p className="text-sm text-text-muted">Você concluiu todas as fases. Parabéns!</p>
      </Card>
    );
  }
  return (
    <Card className="space-y-3 border-brand-500">
      <p className="text-sm font-semibold text-brand-600">
        Próximo passo · {MARKETPLACE_LABELS[journey.marketplace]}
      </p>
      <p className="font-semibold">{nextActionText(journey.nextAction)}</p>
      <ButtonLink to={`/jornada/${journey.id}`} className="w-full">
        Ver na jornada
      </ButtonLink>
    </Card>
  );
}

/** Início (Documento Mestre, módulo 1). */
export function DashboardPage() {
  const me = useCurrentUser();
  const dashboard = useDashboard();
  const firstName = me.name.split(' ')[0];

  return (
    <>
      <PageHeader
        title={`Olá, ${firstName}!`}
        description={dashboard.data?.business?.name ?? undefined}
      />
      <div className="space-y-4">
        {!me.emailVerified && <VerifyEmailBanner email={me.email} />}

        {dashboard.isPending ? (
          <LoadingBlock />
        ) : dashboard.isError ? (
          <ErrorBlock onRetry={() => dashboard.refetch()} />
        ) : (
          <>
            <NextActionCard dashboard={dashboard.data} />
            <InitialAnalysisCard />

            <section aria-labelledby="journeys-title" className="space-y-3">
              <h2 id="journeys-title" className="font-semibold">
                Seus marketplaces
              </h2>
              {dashboard.data.journeys.map((journey) => (
                <Link key={journey.id} to={`/jornada/${journey.id}`} className="block">
                  <Card className="space-y-3 transition-colors hover:border-brand-500">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">{MARKETPLACE_LABELS[journey.marketplace]}</h3>
                      <span className="text-sm text-text-muted">
                        {journey.completed
                          ? 'Concluída'
                          : `${JOURNEY_PHASE_LABELS[journey.currentPhase]} · ${journey.progress.percent}%`}
                      </span>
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
            </section>

            <Link to="/estrategista" className="block">
              <Card className="flex items-center gap-3 transition-colors hover:border-brand-500">
                <MessageCircle className="size-6 shrink-0 text-brand-600" aria-hidden="true" />
                <div>
                  <h2 className="font-semibold">Estrategista</h2>
                  <p className="text-sm text-text-muted">
                    Tire dúvidas e planeje os próximos passos.
                  </p>
                </div>
              </Card>
            </Link>

            <section aria-labelledby="activities-title" className="space-y-3">
              <h2 id="activities-title" className="font-semibold">
                Últimas atividades
              </h2>
              {dashboard.data.activities.length === 0 ? (
                <p className="text-sm text-text-muted">Nenhuma atividade ainda.</p>
              ) : (
                <Card className="divide-y divide-border p-0!">
                  {dashboard.data.activities.map((activity) => (
                    <div key={activity.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
                      <span>{activity.summary}</span>
                      <time dateTime={activity.createdAt} className="shrink-0 text-text-muted">
                        {dateFormat.format(new Date(activity.createdAt))}
                      </time>
                    </div>
                  ))}
                </Card>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
