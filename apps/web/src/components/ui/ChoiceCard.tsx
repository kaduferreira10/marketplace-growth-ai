import type { InputHTMLAttributes, ReactNode } from 'react';

interface ChoiceCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type: 'radio' | 'checkbox';
  children: ReactNode;
}

/** Opção grande e fácil de tocar no celular (rádio ou caixa de seleção). */
export function ChoiceCard({ type, children, className = '', ...props }: ChoiceCardProps) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium transition-colors has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:ring-2 has-focus-visible:ring-brand-100 ${className}`}
    >
      <input type={type} className="size-5 shrink-0 accent-brand-600" {...props} />
      <span>{children}</span>
    </label>
  );
}
