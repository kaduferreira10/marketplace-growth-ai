import { Check } from 'lucide-react';
import type { JourneyTask } from './use-journeys';

interface TaskItemProps {
  task: JourneyTask;
  /** Fase concluída: só leitura. */
  locked: boolean;
  pending: boolean;
  onChange: (status: 'TODO' | 'DONE' | 'SKIPPED') => void;
}

export function TaskItem({ task, locked, pending, onChange }: TaskItemProps) {
  const done = task.status === 'DONE';
  const skipped = task.status === 'SKIPPED';
  const disabled = locked || pending;

  function skip() {
    // Pular uma tarefa obrigatória exige confirmação (RN-03.5).
    if (
      window.confirm(`Pular a tarefa "${task.title}"? Ela deixa de bloquear a conclusão da fase.`)
    ) {
      onChange('SKIPPED');
    }
  }

  return (
    <li className="flex gap-3 py-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Desmarcar: ${task.title}` : `Marcar como feita: ${task.title}`}
        disabled={disabled || skipped}
        onClick={() => onChange(done ? 'TODO' : 'DONE')}
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg border-2 transition-colors disabled:cursor-not-allowed ${
          done ? 'border-brand-600 bg-brand-600 text-white' : 'border-border bg-surface'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        {done && <Check className="size-5" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1 space-y-1">
        <p
          className={`text-sm font-medium ${done || skipped ? 'text-text-muted line-through' : ''}`}
        >
          {task.title}
        </p>
        {task.description && <p className="text-sm text-text-muted">{task.description}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
          <span>{task.required ? 'Obrigatória' : 'Opcional'}</span>
          {skipped && <span className="font-medium">Pulada</span>}
          {!locked && task.required && task.status === 'TODO' && (
            <button
              type="button"
              onClick={skip}
              disabled={pending}
              className="min-h-8 font-medium text-brand-600 underline underline-offset-2"
            >
              Pular
            </button>
          )}
          {!locked && skipped && (
            <button
              type="button"
              onClick={() => onChange('TODO')}
              disabled={pending}
              className="min-h-8 font-medium text-brand-600 underline underline-offset-2"
            >
              Desfazer
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
