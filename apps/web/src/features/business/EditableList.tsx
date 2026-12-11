import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

interface FormCardProps {
  title: string;
  children: ReactNode;
  /** Valida e salva; devolve a mensagem de erro, se houver. */
  onSubmit: () => Promise<string | null>;
  onCancel: () => void;
}

/** Formulário de cadastro/edição com Salvar e Cancelar e mensagem de erro. */
export function FormCard({ title, children, onSubmit, onCancel }: FormCardProps) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      setError(await onSubmit());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-brand-500">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <h2 className="font-semibold">{title}</h2>
        {children}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** Primeira mensagem de um safeParse do Zod, ou null se válido. */
export function firstIssue(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.success ? null : (result.error?.issues[0]?.message ?? 'Dados inválidos.');
}

interface EditableListProps<T extends { id: string }> {
  items: T[];
  addLabel: string;
  empty: ReactNode;
  renderItem: (item: T) => ReactNode;
  /** item null = novo. `close` fecha o formulário depois de salvar. */
  renderForm: (item: T | null, close: () => void) => ReactNode;
  /** Sem esta função, o item não pode ser excluído. */
  onDelete?: (item: T) => Promise<unknown>;
  /** Texto da confirmação de exclusão. */
  deleteMessage?: (item: T) => string;
  /** Itens que não podem ser editados nem excluídos aqui. */
  readOnly?: (item: T) => boolean;
  /** Conteúdo à esquerda do item (ex.: caixa de marcar). */
  leading?: (item: T) => ReactNode;
}

/** Lista de cadastros com adicionar, editar e excluir no próprio lugar (sem modais). */
export function EditableList<T extends { id: string }>({
  items,
  addLabel,
  empty,
  renderItem,
  renderForm,
  onDelete,
  deleteMessage = () => 'Excluir este item?',
  readOnly = () => false,
  leading,
}: EditableListProps<T>) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const close = () => setEditing(null);

  async function remove(item: T) {
    if (!onDelete || !window.confirm(deleteMessage(item))) return;
    setError(null);
    try {
      await onDelete(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.');
    }
  }

  return (
    <div className="space-y-3">
      {editing === 'new' ? (
        renderForm(null, close)
      ) : (
        <Button className="w-full sm:w-auto" onClick={() => setEditing('new')}>
          <Plus className="mr-1.5 size-4" aria-hidden="true" />
          {addLabel}
        </Button>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {items.length === 0 && editing !== 'new' ? (
        <Card className="text-sm text-text-muted">{empty}</Card>
      ) : (
        <ul className="space-y-3">
          {items.map((item) =>
            editing === item.id ? (
              <li key={item.id}>{renderForm(item, close)}</li>
            ) : (
              <li key={item.id}>
                <Card className="flex gap-3 p-4">
                  {leading?.(item)}
                  <div className="min-w-0 flex-1 space-y-1 text-sm">{renderItem(item)}</div>
                  {!readOnly(item) && (
                    <div className="-my-2 -mr-2 flex shrink-0 items-start">
                      <IconButton label="Editar" onClick={() => setEditing(item.id)}>
                        <Pencil className="size-4" aria-hidden="true" />
                      </IconButton>
                      {onDelete && (
                        <IconButton label="Excluir" onClick={() => remove(item)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconButton>
                      )}
                    </div>
                  )}
                </Card>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted hover:text-text"
    >
      {children}
    </button>
  );
}

/** "2026-12-20" → "20/12/2026" (sem passar por fuso horário). */
export function formatDate(value: string) {
  const [y, m, d] = value.split('-');
  return `${d}/${m}/${y}`;
}

/** Hoje no fuso do navegador, no formato AAAA-MM-DD. */
export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
