import { JOURNEY_PHASE_LABELS, MARKETPLACE_LABELS } from '@mgai/shared';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { useCurrentUser } from '../auth/use-me';
import { VerifyEmailBanner } from '../auth/VerifyEmailBanner';
import { PhaseProgress } from '../journey/PhaseProgress';
import { useDashboard } from './use-dashboard';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Início (Documento Mestre, módulo 1). Próxima tarefa e progresso chegam na Etapa 5. */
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
            <section aria-labelledby="journeys-title" className="space-y-3">
              <h2 id="journeys-title" className="font-semibold">
                Seus marketplaces
              </h2>
              {dashboard.data.journeys.map((journey) => (
                <Link key={journey.id} to="/jornada" className="block">
                  <Card className="space-y-3 transition-colors hover:border-brand-500">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">{MARKETPLACE_LABELS[journey.marketplace]}</h3>
                      <span className="text-sm text-text-muted">
                        Fase: {JOURNEY_PHASE_LABELS[journey.currentPhase]}
                      </span>
                    </div>
                    <PhaseProgress current={journey.currentPhase} />
                  </Card>
                </Link>
              ))}
            </section>

            <Card className="space-y-2">
              <h2 className="font-semibold">Próxima tarefa</h2>
              <p className="text-sm text-text-muted">
                As tarefas de cada fase da jornada serão liberadas em breve. Aqui você verá o
                próximo passo recomendado.
              </p>
            </Card>

            <Link to="/estrategista" className="block">
              <Card className="flex items-center gap-3 transition-colors hover:border-brand-500">
                <MessageCircle className="size-6 shrink-0 text-brand-600" aria-hidden="true" />
                <div>
                  <h2 className="font-semibold">Estrategista</h2>
                  <p className="text-sm text-text-muted">
                    Em breve: tire dúvidas e planeje os próximos passos.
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
