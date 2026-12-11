import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { UsageNote } from '../../components/ui/UsageNote';
import {
  createConversation,
  useConversations,
  useDeleteConversation,
  useStrategistUsage,
} from './use-strategist';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Estrategista: lista de conversas (RN-05). */
export function StrategistPage() {
  const conversations = useConversations();
  const usage = useStrategistUsage();
  const remove = useDeleteConversation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function start() {
    setError(null);
    setCreating(true);
    try {
      navigate(`/estrategista/${await createConversation()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível começar a conversa.');
      setCreating(false);
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Excluir a conversa "${title}"?`)) return;
    try {
      await remove.mutateAsync(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.');
    }
  }

  return (
    <>
      <PageHeader
        title="Estrategista"
        description="Tire dúvidas e planeje os próximos passos do seu negócio."
      />
      <div className="space-y-4">
        <UsageNote usage={usage.data} unit="consultas" />
        <Button className="w-full sm:w-auto" onClick={start} disabled={creating}>
          <Plus className="mr-1.5 size-4" aria-hidden="true" />
          Nova conversa
        </Button>
        {error && <Alert tone="error">{error}</Alert>}
        {conversations.isPending ? (
          <LoadingBlock />
        ) : conversations.isError ? (
          <ErrorBlock onRetry={() => conversations.refetch()} />
        ) : conversations.data.length === 0 ? (
          <Card className="text-sm text-text-muted">
            Nenhuma conversa ainda. Comece perguntando, por exemplo, como escolher seu primeiro
            produto.
          </Card>
        ) : (
          <ul className="space-y-3">
            {conversations.data.map((c) => (
              <li key={c.id}>
                <Card className="flex items-center gap-2 p-0!">
                  <Link
                    to={`/estrategista/${c.id}`}
                    className="flex min-h-16 min-w-0 flex-1 items-center gap-3 p-4"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.title}</span>
                      <span className="block text-xs text-text-muted">
                        {dateFormat.format(new Date(c.updatedAt))}
                      </span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-text-muted" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    aria-label={`Excluir: ${c.title}`}
                    title="Excluir"
                    onClick={() => handleDelete(c.id, c.title)}
                    className="mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted hover:text-text"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
