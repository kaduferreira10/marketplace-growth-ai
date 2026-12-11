import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface PageHeaderProps {
  title: ReactNode;
  description?: string;
  /** Link de volta para a página anterior da seção. */
  back?: { to: string; label: string };
  /** Ação principal da página (ex.: botão Adicionar). */
  action?: ReactNode;
}

export function PageHeader({ title, description, back, action }: PageHeaderProps) {
  return (
    <header className="mb-6 space-y-1">
      {back && (
        <Link
          to={back.to}
          className="-ml-1 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-brand-600"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-bold tracking-tight break-words">{title}</h1>
        {action}
      </div>
      {description && <p className="text-text-muted">{description}</p>}
    </header>
  );
}
