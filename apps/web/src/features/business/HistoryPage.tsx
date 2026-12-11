import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { BACK_TO_BUSINESS } from './sections';
import { useActivities } from './use-business';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Histórico completo de atividades (RN-12.2). */
export function HistoryPage() {
  const activities = useActivities();
  const items = activities.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <PageHeader
        title="Histórico"
        description="Tudo o que você já fez, do mais recente ao mais antigo."
        back={BACK_TO_BUSINESS}
      />
      {activities.isPending ? (
        <LoadingBlock />
      ) : activities.isError ? (
        <ErrorBlock onRetry={() => activities.refetch()} />
      ) : items.length === 0 ? (
        <Card className="text-sm text-text-muted">Nenhuma atividade ainda.</Card>
      ) : (
        <div className="space-y-4">
          <Card className="p-0!">
            <ol className="divide-y divide-border">
              {items.map((a) => (
                <li key={a.id} className="space-y-0.5 px-4 py-3 text-sm">
                  <p className="break-words">{a.summary}</p>
                  <p className="text-xs text-text-muted">
                    {dateFormat.format(new Date(a.createdAt))}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
          {activities.hasNextPage && (
            <Button
              variant="secondary"
              className="w-full"
              disabled={activities.isFetchingNextPage}
              onClick={() => activities.fetchNextPage()}
            >
              {activities.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
