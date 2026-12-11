import { Plus, X } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';

interface TagInputProps {
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  max: number;
  placeholder?: string;
}

/** Lista curta de textos livres (ex.: nichos). Enter ou "Adicionar" incluem o item. */
export function TagInput({ label, hint, values, onChange, max, placeholder }: TagInputProps) {
  const id = useId();
  const [text, setText] = useState('');
  const full = values.length >= max;

  function add() {
    const value = text.trim().replace(/\s+/g, ' ');
    if (value.length < 2 || full) return;
    if (!values.some((v) => v.toLowerCase() === value.toLowerCase())) {
      onChange([...values, value.slice(0, 80)]);
    }
    setText('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      add();
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          maxLength={80}
          disabled={full}
          placeholder={full ? `Máximo de ${max} itens` : placeholder}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="block min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-surface-muted"
        />
        <button
          type="button"
          onClick={add}
          disabled={full || text.trim().length < 2}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-semibold disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {values.map((value) => (
            <li
              key={value}
              className="flex items-center gap-1 rounded-full bg-brand-50 py-1 pr-1 pl-3 text-sm text-brand-700"
            >
              <span className="break-all">{value}</span>
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== value))}
                aria-label={`Remover ${value}`}
                className="flex size-8 items-center justify-center rounded-full hover:bg-brand-100"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
