import {
  JOURNEY_PHASE_LABELS,
  MARKETPLACE_LABELS,
  taskInputSchema,
  type TaskScope,
} from '@mgai/shared';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { CheckButton } from '../../components/ui/CheckButton';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { formatDate } from '../../lib/dates';
import { BACK_TO_BUSINESS } from './sections';
import {
  useCreateTask,
  useDeleteTask,
  usePlannerTasks,
  useUpdatePlannerTask,
  type PlannerTask,
} from './use-business';

const SCOPES: { value: TaskScope; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'USER', label: 'Minhas' },
  { value: 'JOURNEY', label: 'Da jornada' },
];

function TaskForm({ task, close }: { task: PlannerTask | null; close: () => void }) {
  const create = useCreateTask();
  const update = useUpdatePlannerTask();
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    dueDate: task?.dueDate ?? '',
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    const parsed = taskInputSchema.safeParse({ ...form, dueDate: form.dueDate || null });
    if (!parsed.success) return firstIssue(parsed);
    if (task) await update.mutateAsync({ id: task.id, ...parsed.data });
    else await create.mutateAsync(parsed.data);
    close();
    return null;
  }

  return (
    <FormCard title={task ? 'Editar tarefa' : 'Nova tarefa'} onSubmit={submit} onCancel={close}>
      <TextField
        label="Tarefa"
        value={form.title}
        onChange={(e) => set({ title: e.target.value })}
      />
      <TextField
        label="Prazo (opcional)"
        type="date"
        value={form.dueDate}
        onChange={(e) => set({ dueDate: e.target.value })}
      />
      <TextArea
        label="Detalhes (opcional)"
        value={form.description}
        onChange={(e) => set({ description: e.target.value })}
      />
    </FormCard>
  );
}

/** Quadro do planejador (RN-10.1): tarefas avulsas e as da fase atual de cada jornada. */
export function TasksPage() {
  const [params, setParams] = useSearchParams();
  const scope = SCOPES.find((s) => s.value === params.get('filtro'))?.value ?? 'ALL';
  const tasks = usePlannerTasks(scope);
  const update = useUpdatePlannerTask();
  const remove = useDeleteTask();
  const [error, setError] = useState<string | null>(null);

  async function toggle(task: PlannerTask) {
    setError(null);
    try {
      await update.mutateAsync({ id: task.id, status: task.status === 'DONE' ? 'TODO' : 'DONE' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    }
  }

  // Pendentes primeiro; concluídas e puladas no fim.
  const sorted = [...(tasks.data ?? [])].sort(
    (a, b) => Number(a.status !== 'TODO') - Number(b.status !== 'TODO'),
  );

  return (
    <>
      <PageHeader
        title="Tarefas"
        description="Suas tarefas e as da fase atual de cada jornada."
        back={BACK_TO_BUSINESS}
      />
      <div
        role="tablist"
        aria-label="Filtro"
        className="mb-4 grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1"
      >
        {SCOPES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="tab"
            aria-selected={s.value === scope}
            onClick={() => setParams({ filtro: s.value }, { replace: true })}
            className={`min-h-10 rounded-md px-2 text-sm font-medium ${
              s.value === scope ? 'bg-surface shadow-sm' : 'text-text-muted'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {tasks.isPending ? (
        <LoadingBlock />
      ) : tasks.isError ? (
        <ErrorBlock onRetry={() => tasks.refetch()} />
      ) : (
        <EditableList
          items={sorted}
          addLabel="Adicionar tarefa"
          empty={
            scope === 'JOURNEY'
              ? 'Nenhuma tarefa da jornada em andamento.'
              : 'Nenhuma tarefa por aqui. Adicione o que você precisa fazer.'
          }
          renderForm={(item, close) => <TaskForm task={item} close={close} />}
          onDelete={(item) => remove.mutateAsync(item.id)}
          deleteMessage={(item) => `Excluir a tarefa "${item.title}"?`}
          readOnly={(item) => item.journey !== null}
          leading={(item) => (
            <CheckButton
              checked={item.status === 'DONE'}
              label={item.title}
              disabled={update.isPending || item.status === 'SKIPPED'}
              onToggle={() => toggle(item)}
            />
          )}
          renderItem={(item) => {
            const resolved = item.status !== 'TODO';
            return (
              <>
                <p
                  className={`font-medium break-words ${resolved ? 'text-text-muted line-through' : ''}`}
                >
                  {item.title}
                </p>
                {item.description && !item.journey && (
                  <p className="text-text-muted break-words">{item.description}</p>
                )}
                <p className="text-xs text-text-muted">
                  {item.journey ? (
                    <Link
                      to={`/jornada/${item.journey.id}`}
                      className="font-medium text-brand-600 underline underline-offset-2"
                    >
                      Jornada {MARKETPLACE_LABELS[item.journey.marketplace]}
                      {item.phase && ` · ${JOURNEY_PHASE_LABELS[item.phase]}`}
                    </Link>
                  ) : (
                    'Minha tarefa'
                  )}
                  {item.status === 'SKIPPED' && ' · Pulada'}
                  {item.dueDate && ` · Prazo ${formatDate(item.dueDate)}`}
                </p>
              </>
            );
          }}
        />
      )}
    </>
  );
}
