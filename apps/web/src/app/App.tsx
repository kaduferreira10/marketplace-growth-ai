import { MARKETPLACE_LABELS, MARKETPLACES } from '@mgai/shared';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { api } from '../lib/api';

async function fetchHealth() {
  const res = await api.health.$get();
  // 503 também traz o corpo com o estado do banco.
  if (!res.ok && res.status !== 503) throw new Error('API indisponível');
  return res.json();
}

/** Página provisória da Etapa 1 — confirma que frontend e API estão integrados. */
export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: fetchHealth });
  const status = health.isPending
    ? 'loading'
    : health.isError || health.data.status !== 'ok'
      ? 'error'
      : 'ok';

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-10">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-brand-600">Marketplace Growth AI</p>
        <h1 className="text-2xl font-bold tracking-tight">Seu estrategista para vender online</h1>
        <p className="text-text-muted">
          Orientação para começar e crescer em{' '}
          {MARKETPLACES.map((m) => MARKETPLACE_LABELS[m]).join(' e ')}.
        </p>
      </header>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Status do sistema</h2>
          <StatusBadge status={status} />
        </div>
        <p className="text-sm text-text-muted">
          Ambiente em construção (Etapa 1 — Fundação). As funcionalidades serão liberadas nas
          próximas etapas.
        </p>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => health.refetch()}
          disabled={health.isFetching}
        >
          Verificar novamente
        </Button>
      </Card>
    </main>
  );
}
