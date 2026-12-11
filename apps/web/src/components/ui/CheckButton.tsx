import { Check } from 'lucide-react';

interface CheckButtonProps {
  checked: boolean;
  /** Texto da tarefa, para o rótulo acessível. */
  label: string;
  disabled?: boolean;
  onToggle: () => void;
}

/** Caixa de marcar tarefa, com área de toque de 44 px. */
export function CheckButton({ checked, label, disabled = false, onToggle }: CheckButtonProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? `Desmarcar: ${label}` : `Marcar como feita: ${label}`}
      disabled={disabled}
      onClick={onToggle}
      className={`flex size-11 shrink-0 items-center justify-center rounded-lg border-2 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-border bg-surface'
      }`}
    >
      {checked && <Check className="size-5" aria-hidden="true" />}
    </button>
  );
}
